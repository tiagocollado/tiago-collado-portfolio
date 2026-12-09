import { LISTENBRAINZ_USERNAME } from 'astro:env/server';

/*
 * El tema que suena ahora (si hay uno) y los últimos cinco, según
 * ListenBrainz. Corre a pedido, como "/". Siempre responde JSON con `state`:
 * ok, empty, user-not-found, not-configured, rate-limited, timeout o
 * unavailable.
 */
export const prerender = false;

const LISTENBRAINZ_API_URL = 'https://api.listenbrainz.org/1/user';
const RECENT_TRACKS_TO_SHOW = 5;
const LISTENBRAINZ_TIMEOUT_MS = 5000;

// La documentación pide no hacer más de un pedido por segundo. El endpoint
// hace dos (las escuchas y lo que suena), así que espera entre uno y otro.
const PAUSE_BETWEEN_REQUESTS_MS = 1000;

// La documentación exige un User-Agent con nombre, versión y un contacto.
const USER_AGENT = 'Gotya/1.0 ( https://tiagocollado.vercel.app )';

// La CDN de Vercel guarda la respuesta 30 s: ListenBrainz recibe como mucho
// dos pedidos cada 30 s por región, con cualquier cantidad de visitas. Los
// errores no se guardan, así el próximo pedido vuelve a intentar.
const CACHE_SUCCESS = 'public, s-maxage=30, stale-while-revalidate=60';
const CACHE_ERROR = 'no-store';

export async function GET() {
  if (!LISTENBRAINZ_USERNAME) {
    return errorResponse('not-configured', 500);
  }

  const userUrl = `${LISTENBRAINZ_API_URL}/${encodeURIComponent(LISTENBRAINZ_USERNAME)}`;

  // Las escuchas son lo principal: si fallan, el widget muestra el error.
  const listens = await requestListenBrainz(`${userUrl}/listens?count=${RECENT_TRACKS_TO_SHOW}`);
  if (listens.state) {
    return errorResponse(listens.state, listens.httpStatus);
  }

  // Lo que suena es un extra: si falla, se muestran las escuchas sin "en vivo".
  // Si ya no quedan pedidos en la ventana del límite, ni se intenta.
  let playingNow = null;
  if (listens.remainingRequests !== 0) {
    await wait(PAUSE_BETWEEN_REQUESTS_MS);
    const response = await requestListenBrainz(`${userUrl}/playing-now`);
    if (!response.state) playingNow = response.payload.listens?.[0] ?? null;
  }

  const recent = (listens.payload.listens ?? []).map((listen) => normalizeListen(listen, false));
  const tracks = playingNow ? [normalizeListen(playingNow, true), ...recent] : recent;

  const body = tracks.length > 0 ? { state: 'ok', tracks } : { state: 'empty', tracks: [] };
  return Response.json(body, { headers: { 'Cache-Control': CACHE_SUCCESS } });
}

/*
 * Devuelve { payload, remainingRequests } o, si falla, { state, httpStatus }.
 * Como intermediario, el endpoint responde 502 si ListenBrainz rechazó el
 * pedido o respondió algo que no se entiende, y 503 si está caído o limitando.
 */
async function requestListenBrainz(url) {
  // fetch no tiene timeout propio.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), LISTENBRAINZ_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });

    if (response.status === 404) {
      console.error('[now-playing] ListenBrainz no encontró el usuario');
      return { state: 'user-not-found', httpStatus: 502 };
    }
    if (response.status === 429) {
      console.error('[now-playing] ListenBrainz limitó el pedido; la ventana se libera en',
        response.headers.get('X-RateLimit-Reset-In'), 's');
      return { state: 'rate-limited', httpStatus: 503 };
    }
    if (!response.ok) {
      console.error('[now-playing] ListenBrainz respondió', response.status);
      return { state: 'unavailable', httpStatus: response.status >= 500 ? 503 : 502 };
    }

    const data = await response.json();
    if (!data?.payload) {
      console.error('[now-playing] ListenBrainz respondió sin payload');
      return { state: 'unavailable', httpStatus: 502 };
    }

    const remaining = response.headers.get('X-RateLimit-Remaining');
    return { payload: data.payload, remainingRequests: remaining === null ? null : Number(remaining) };
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error('[now-playing] ListenBrainz no respondió en', LISTENBRAINZ_TIMEOUT_MS, 'ms');
      return { state: 'timeout', httpStatus: 504 };
    }
    // Incluye el JSON inválido (SyntaxError) y las fallas de red.
    console.error('[now-playing] Falló el pedido a ListenBrainz:', error.name);
    return { state: 'unavailable', httpStatus: 502 };
  } finally {
    clearTimeout(timeoutId);
  }
}

/*
 * Título, artista y álbum salen siempre de lo que registró el reproductor
 * (`track_metadata`), nunca del emparejamiento con MusicBrainz
 * (`mbid_mapping`), que a veces se equivoca de tema. Los textos vacíos pasan
 * a null. El que suena no trae `listened_at`.
 */
function normalizeListen(listen, isNowPlaying) {
  const metadata = listen.track_metadata ?? {};

  return {
    title: metadata.track_name || null,
    artist: metadata.artist_name || null,
    album: metadata.release_name || null,
    coverUrl: coverUrlFor(metadata),
    isNowPlaying,
    playedAt: isNowPlaying || !listen.listened_at ? null : new Date(listen.listened_at * 1000).toISOString(),
  };
}

/*
 * La portada viene del emparejamiento, así que solo se usa si el emparejamiento
 * es del mismo tema: con "Drake – Sticky" emparejado con "Adam Drake – Up
 * Sticks", la tapa sería la de otro disco. Si no coinciden título y artista, o
 * no hay portada, devuelve null y el widget muestra la G.
 */
function coverUrlFor(metadata) {
  const mapping = metadata.mbid_mapping;
  if (!mapping?.caa_release_mbid || !mapping.recording_name) return null;

  const sameTitle = normalizeName(metadata.track_name) === normalizeName(mapping.recording_name);
  if (!sameTitle || !isSameArtist(metadata.artist_name, mapping.artists)) return null;

  // Con `caa_id` se pide la misma imagen que muestra ListenBrainz; sin él, la
  // tapa frontal de la edición. 250 px es la variante más chica.
  const image = mapping.caa_id ? mapping.caa_id : 'front';
  return `https://coverartarchive.org/release/${mapping.caa_release_mbid}/${image}-250.jpg`;
}

// Vale el primer artista del crédito o el crédito entero: "Kendrick Lamar"
// coincide con "Kendrick Lamar ft. Rihanna", pero "Drake" no con "Adam Drake".
function isSameArtist(artistName, mappingArtists = []) {
  const fullCredit = mappingArtists.map((artist) => artist.artist_credit_name + artist.join_phrase).join('');
  const candidates = [fullCredit, mappingArtists[0]?.artist_credit_name];
  return candidates.some((candidate) => candidate && normalizeName(candidate) === normalizeName(artistName));
}

/*
 * Compara nombres sin lo que cambia entre servicios para el mismo tema:
 * mayúsculas, acentos, puntuación, los invitados ("feat.", "ft.", "with") y el
 * sufijo de remasterización. "LOYALTY. FEAT. RIHANNA." queda "loyalty", igual
 * que "LOYALTY.".
 */
function normalizeName(name = '') {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[([][^)\]]*\b(feat|ft|featuring|with)\b[^)\]]*[)\]]/g, ' ')
    .replace(/\s(feat|ft|featuring)\.?\s.*$/, ' ')
    .replace(/\s-\s.*remaster.*$/, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorResponse(state, httpStatus) {
  return Response.json({ state }, { status: httpStatus, headers: { 'Cache-Control': CACHE_ERROR } });
}
