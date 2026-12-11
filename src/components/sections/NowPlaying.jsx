import { useEffect, useRef, useState } from 'react';

/*
 * Lo que estoy escuchando, con datos de ListenBrainz, como un tocadiscos. Pide
 * los datos al endpoint propio, nunca a ListenBrainz directo. Arriba va el
 * tema destacado (el que suena o, si no suena nada, el último) y abajo, en
 * "Venía sonando", los cinco anteriores, sin repetirlo. El disco gira siempre;
 * si de verdad suena algo lo dice el cartel "En vivo". Los temas van como
 * texto: el único link es el crédito, al perfil público.
 *
 * Nunca muestra un error. Arranca con la copia del build (`initialTracks`, los
 * últimos temas al generar el sitio) y solo la reemplaza una respuesta `ok`
 * del endpoint; cualquier otra respuesta deja lo que se estaba mostrando. Sin
 * copia y sin respuesta buena, muestra el disco con una frase neutra.
 */

const ENDPOINT = '/api/now-playing.json';

// El endpoint cachea 30 s: pedir más seguido al volver a la pestaña no trae
// nada nuevo.
const REFRESH_AFTER_MS = 60_000;

// Los temas de "Venía sonando". Tiene que coincidir con TRACKS_IN_LIST de
// src/utils/listenBrainz.js, que no se importa acá porque es de servidor.
// Con el destacado, el widget muestra seis.
const TRACKS_IN_LIST = 5;
const TRACKS_TO_SHOW = TRACKS_IN_LIST + 1;

const LIST_LABEL_ID = 'now-playing-list-label';

// Las comparten el rótulo de la lista y su lugar en el esqueleto de carga, así
// los dos ocupan una línea del mismo alto.
const LIST_LABEL_CLASSES = 'text-[11px] font-mono uppercase tracking-[0.18em]';

// 44 px con el dedo y 28 px con mouse. En escritorio el widget va en posición
// absoluta junto al texto del About y se midió con este alto: si cambia, hay
// que volver a medir que entre.
const ROW_HEIGHT = 'h-11 pointer-fine:h-7';

// El endpoint siempre manda JSON con `state`, también en los errores, así que
// no hace falta mirar el código HTTP. Solo `ok` con temas trae algo para
// mostrar; todo lo demás (vacío, cualquier error) devuelve null. El endpoint
// y la copia del build mandan el destacado primero y la lista después.
function tracksFromResponse(body) {
  if (body?.state === 'ok' && body.tracks?.length > 0) return body.tracks.slice(0, TRACKS_TO_SHOW);
  return null;
}

/*
 * Cuando el pedido falla, se queda lo que había. Mientras cargaba sin copia,
 * pasa a la frase sin datos. Si había temas, se quedan, pero ninguno sigue "en
 * vivo": es una respuesta vieja y no se sabe si todavía suena.
 */
function keepAfterFailure(current) {
  if (current.status === 'loading') return { status: 'no-tracks' };
  if (current.status === 'ok') {
    return { status: 'ok', tracks: current.tracks.map((track) => ({ ...track, isNowPlaying: false })) };
  }
  return current;
}

function initialView(initialTracks) {
  if (initialTracks?.length > 0) return { status: 'ok', tracks: initialTracks.slice(0, TRACKS_TO_SHOW) };
  return { status: 'loading' };
}

export default function NowPlaying({ texts, profileUrl, initialTracks = null }) {
  const [view, setView] = useState(() => initialView(initialTracks));
  const [contentRef, contentHeight] = useElementHeight();

  useEffect(() => {
    let lastFetchAt = 0;
    let controller;

    async function load() {
      controller?.abort();
      controller = new AbortController();
      lastFetchAt = Date.now();
      try {
        const response = await fetch(ENDPOINT, { signal: controller.signal });
        const tracks = tracksFromResponse(await response.json());
        setView((current) => (tracks ? { status: 'ok', tracks } : keepAfterFailure(current)));
      } catch (error) {
        // Red caída o JSON roto: lo mismo que una respuesta de error.
        if (error.name !== 'AbortError') setView(keepAfterFailure);
      }
    }

    function onVisibilityChange() {
      const isBack = document.visibilityState === 'visible';
      if (isBack && Date.now() - lastFetchAt > REFRESH_AFTER_MS) load();
    }

    load();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      controller?.abort();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const featured = view.status === 'ok' ? view.tracks[0] : null;
  const previousTracks = view.status === 'ok' ? view.tracks.slice(1) : [];
  // Solo el destacado puede sonar: la lista son siempre escuchas terminadas.
  const isLive = featured?.isNowPlaying === true;

  return (
    <div>
      <h3 className="text-[11px] font-mono tracking-[0.2em] uppercase text-(--ink-secondary)">{texts.label}</h3>

      {/* El alto sigue al del contenido con una transición, así el cambio de
          estado desliza en vez de saltar. box-content: el alto medido incluye
          el padding y el borde va por fuera. */}
      <div
        className="mt-3 box-content overflow-hidden rounded-xl border border-(--border-default) bg-(--color-surface) transition-[height] duration-600 ease-expo-out"
        style={{ height: contentHeight ?? 'auto' }}
      >
        <div ref={contentRef} className="p-4">
          <div className="flex justify-end">
            <LiveSign isLive={isLive} label={texts.live} />
          </div>

          <div className="mt-3">
            {view.status === 'loading' && <LoadingSkeleton label={texts.loading} />}

            {view.status === 'ok' && (
              <>
                <Turntable track={featured} />
                {previousTracks.length > 0 && <Tracklist tracks={previousTracks} label={texts.listLabel} />}
              </>
            )}

            {view.status === 'no-tracks' && <EmptyTurntable message={texts.noTracks} />}
          </div>

          {/* El crédito va en todos los estados, también sin datos. */}
          <div className="flex justify-end mt-2">
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="link"
              className="text-[11px] leading-none font-mono tracking-[0.18em] transition-colors duration-300 ease-expo-out text-(--ink-muted) hover:text-accent"
            >
              {texts.credit}
              <span className="sr-only select-none"> {texts.opensNewTab}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/*
 * Se ve siempre. Apagado: borde y texto en gris, decorativo (aria-hidden),
 * porque "En vivo" leído sería falso; con la copia del build, mientras carga
 * o sin datos tampoco se sabe si suena algo. Prendido (el destacado suena
 * ahora): relleno terracota con tinta #111110 fija (5:1), un punto al lado
 * que late y el texto visible para lectores de pantalla.
 *
 * El estado no depende solo del color: prendido suma el punto y el cartel
 * pasa de contorno a bloque lleno. El punto ocupa su lugar también apagado
 * (con visibility: hidden), así el cartel no se corre al prenderse. Con
 * movimiento reducido, el punto queda fijo.
 */
function LiveSign({ isLive, label }) {
  return (
    <div aria-hidden={isLive ? undefined : true} className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full bg-accent ${isLive ? 'visible motion-safe:animate-live-dot' : 'invisible'}`}
      />
      <span
        className={`block border px-1.5 py-0.5 text-[11px] leading-none font-mono uppercase tracking-[0.18em] transition-colors duration-600 ease-expo-out ${
          isLive ? 'border-accent bg-accent text-[#111110]' : 'border-(--border-strong) text-(--ink-muted)'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

// El título se corta en dos líneas balanceadas para que el bloque mida lo
// mismo que el disco.
function Turntable({ track }) {
  const byline = track.album ? `${track.artist} — ${track.album}` : track.artist;

  return (
    <div className="flex items-center gap-4">
      <Vinyl coverUrl={track.coverUrl} />

      {/* key: si un refresco trae otro tema, el bloque se vuelve a montar y
          entra con un fade. */}
      <div key={`${track.title}-${track.artist}-${track.playedAt}`} className="min-w-0 motion-safe:animate-fade-in">
        <p className="line-clamp-2 text-balance font-display text-base leading-tight text-(--ink-primary)">
          {track.title}
        </p>

        {byline && <p className="mt-1 truncate text-xs leading-relaxed text-(--ink-secondary)">{byline}</p>}
      </div>
    </div>
  );
}

// Los temas anteriores al destacado, sin repetirlo. Se numeran del 02 al 06
// porque siguen al destacado, que sería el 01. El número es decorativo: la
// <ol> ya le da el orden al lector de pantalla.
function Tracklist({ tracks, label }) {
  return (
    <div className="mt-3">
      <p id={LIST_LABEL_ID} className={`${LIST_LABEL_CLASSES} text-(--ink-secondary)`}>
        {label}
      </p>

      <ol aria-labelledby={LIST_LABEL_ID} className="mt-1">
        {tracks.map((track, index) => (
          <li key={`${index}-${track.title}`} className={`flex items-center gap-3 ${ROW_HEIGHT} text-xs`}>
              <span aria-hidden="true" className="w-5 shrink-0 font-mono text-[11px] text-(--ink-secondary)">
                {String(index + 2).padStart(2, '0')}
              </span>

              {/* El artista entra al lado del título o baja a una segunda
                  línea oculta (alto de una línea + overflow-hidden), así nunca
                  queda un "·" suelto. */}
              <span className="flex flex-1 flex-wrap h-4 min-w-0 overflow-hidden">
                <span className="max-w-full truncate text-(--ink-primary)">
                  {track.title}
                </span>
                {track.artist && (
                  <span className="flex-1 basis-16 min-w-0 truncate text-(--ink-secondary)">
                    <span aria-hidden="true" className="px-1.5">
                      ·
                    </span>
                    {track.artist}
                  </span>
                )}
              </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/*
 * Mismos colores en los dos temas, como una imagen. El borde separa el disco
 * de la card en tema oscuro, donde los dos negros casi coinciden. motion-safe
 * evita que la regla global de movimiento reducido haga parpadear la
 * animación infinita. El reflejo va en una capa aparte que no gira. Con
 * portada, la tapa del disco pasa a ser la etiqueta y gira con él.
 */
const RECORD_COLOR = '#111110';
const LABEL_COLOR = '#EDE2CD';
const GROOVE_COLOR = '#F0EDE8';
const GROOVE_RADII = [44, 39, 34, 29];

function Vinyl({ coverUrl = null }) {
  return (
    <div aria-hidden="true" className="relative size-16 shrink-0">
      <div className="relative size-full motion-safe:animate-spin-record">
        <svg viewBox="0 0 100 100" className="size-full">
          <circle cx="50" cy="50" r="49.25" fill={RECORD_COLOR} strokeWidth="1.5" className="stroke-(--ink-subtle)" />
          {GROOVE_RADII.map((radius) => (
            <circle
              key={radius}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={GROOVE_COLOR}
              strokeOpacity="0.08"
              strokeWidth="0.6"
            />
          ))}
          <circle cx="50" cy="50" r="18" fill={LABEL_COLOR} />
          <image href="/favicon.svg" x="39" y="39" width="22" height="22" />
        </svg>
        {/* key: con otra portada, el estado de carga vuelve a empezar. */}
        {coverUrl && <CoverLabel key={coverUrl} src={coverUrl} />}
      </div>

      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full pointer-events-none">
        <defs>
          <linearGradient id="now-playing-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.38" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.1" />
            <stop offset="0.62" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="48.5" fill="url(#now-playing-sheen)" />
      </svg>
    </div>
  );
}

/*
 * La tapa del disco como etiqueta del vinilo: 52% del diámetro, así los surcos
 * siguen viéndose alrededor. Debajo queda la G, que se ve mientras la imagen
 * carga (Cover Art Archive tarda hasta unos segundos) y si la imagen falla.
 * Es decorativa (alt vacío): el título y el artista ya están en el texto.
 * no-referrer: Cover Art Archive no necesita saber desde qué página se pide.
 */
function CoverLabel({ src }) {
  const [status, setStatus] = useState('loading');
  if (status === 'failed') return null;

  return (
    <img
      src={src}
      alt=""
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setStatus('loaded')}
      onError={() => setStatus('failed')}
      className={`absolute left-[24%] top-[24%] size-[52%] rounded-full object-cover transition-opacity duration-600 ease-expo-out ${
        status === 'loaded' ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function EmptyTurntable({ message }) {
  return (
    <div className="flex items-center gap-4 motion-safe:animate-fade-in">
      <Vinyl />
      <p className="text-xs leading-relaxed text-(--ink-secondary)">{message}</p>
    </div>
  );
}

// Mismas medidas que el caso común (el destacado y las cinco filas de "Venía
// sonando"), así el paso de "cargando" a los datos no cambia el alto.
function LoadingSkeleton({ label }) {
  const pulse = 'bg-(--border-default) motion-safe:animate-pulse';
  const bar = `rounded-sm ${pulse}`;
  return (
    <div>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <div className="flex items-center gap-4">
          <div className={`size-16 shrink-0 rounded-full ${pulse}`} />
          <div className="flex-1">
            <div className={`h-4 w-3/4 ${bar}`} />
            <div className={`h-3 w-1/2 mt-2 ${bar}`} />
          </div>
        </div>
        <div className="mt-3">
          {/* La barra va dentro de una línea de texto con las clases del
              rótulo: sola mediría 12 px, y la línea del rótulo, 16,5. */}
          <p className={LIST_LABEL_CLASSES}>
            <span className={`inline-block h-3 w-20 align-middle ${bar}`} />
          </p>
          <div className="mt-1">
            {Array.from({ length: TRACKS_IN_LIST }, (_, index) => (
              <div key={index} className={`flex items-center ${ROW_HEIGHT}`}>
                <div className={`h-2.5 w-3/4 ${bar}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Arranca en null: la card usa 'auto' y la primera medida se aplica sin
// animación, porque CSS no anima desde 'auto'.
function useElementHeight() {
  const ref = useRef(null);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize[0].blockSize);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return [ref, height];
}
