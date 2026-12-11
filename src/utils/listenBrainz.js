/*
 * Pedidos a ListenBrainz y la forma en que el widget de música recibe cada
 * tema. Lo usan el endpoint /api/now-playing.json (a pedido) y el About (en el
 * build, para la copia inicial del widget). Solo corre en el servidor: nunca
 * se importa desde un .jsx.
 */

const LISTENBRAINZ_API_URL = 'https://api.listenbrainz.org/1/user';

/*
 * El widget muestra un tema destacado y, debajo, los cinco anteriores. Sin
 * tema en vivo, los seis son escuchas: la última es el destacado. Con tema en
 * vivo, el destacado es el que suena y la lista usa solo las cinco primeras.
 */
export const TRACKS_IN_LIST = 5;
const LISTENS_TO_FETCH = TRACKS_IN_LIST + 1;
const LISTENBRAINZ_TIMEOUT_MS = 5000;

// La documentación exige un User-Agent con nombre, versión y un contacto.
const USER_AGENT = 'Gotya/1.0 ( https://tiagocollado.vercel.app )';

function userUrl(username) {
  return `${LISTENBRAINZ_API_URL}/${encodeURIComponent(username)}`;
}

/*
 * Las últimas seis escuchas, de la más reciente a la más vieja. Devuelve
 * { tracks, remainingRequests } o, si falla, { state, httpStatus } (ver
 * requestListenBrainz).
 */
export async function fetchRecentListens(username) {
  const response = await requestListenBrainz(`${userUrl(username)}/listens?count=${LISTENS_TO_FETCH}`);
  if (response.state) return response;

  const tracks = (response.payload.listens ?? []).map((listen) => normalizeListen(listen, false));
  return { tracks, remainingRequests: response.remainingRequests };
}

// El tema que suena ahora, o null si no suena nada o el pedido falló.
export async function fetchPlayingNow(username) {
  const response = await requestListenBrainz(`${userUrl(username)}/playing-now`);
  if (response.state) return null;

  const listen = response.payload.listens?.[0];
  return listen ? normalizeListen(listen, true) : null;
}

/*
 * La copia del build: las últimas seis escuchas al generar el sitio,
 * para que el widget tenga algo que mostrar aunque el endpoint falle. Nunca
 * rompe el build: ante cualquier falla devuelve null y el widget sigue sin
 * copia. No pide lo que suena, porque en una página estática "en vivo" no
 * sería cierto.
 *
 * Las páginas /en y /es se generan en el mismo proceso, así que comparten un
 * solo pedido: la promesa queda guardada en el módulo. En `astro dev` dura lo
 * que dure el servidor.
 */
let snapshotPromise = null;

export function getListensSnapshot(username) {
  snapshotPromise ??= loadSnapshot(username);
  return snapshotPromise;
}

async function loadSnapshot(username) {
  if (!username) return null;

  try {
    const listens = await fetchRecentListens(username);
    if (listens.state) {
      console.warn(`[listenbrainz] Sin copia para el widget de música (${listens.state}).`);
      return null;
    }
    return listens.tracks.length > 0 ? listens.tracks : null;
  } catch (error) {
    console.warn('[listenbrainz] Sin copia para el widget de música:', error.name);
    return null;
  }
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
      console.error('[listenbrainz] No se encontró el usuario');
      return { state: 'user-not-found', httpStatus: 502 };
    }
    if (response.status === 429) {
      console.error('[listenbrainz] Pedido limitado; la ventana se libera en',
        response.headers.get('X-RateLimit-Reset-In'), 's');
      return { state: 'rate-limited', httpStatus: 503 };
    }
    if (!response.ok) {
      console.error('[listenbrainz] Respondió', response.status);
      return { state: 'unavailable', httpStatus: response.status >= 500 ? 503 : 502 };
    }

    const data = await response.json();
    if (!data?.payload) {
      console.error('[listenbrainz] Respondió sin payload');
      return { state: 'unavailable', httpStatus: 502 };
    }

    const remaining = response.headers.get('X-RateLimit-Remaining');
    return { payload: data.payload, remainingRequests: remaining === null ? null : Number(remaining) };
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error('[listenbrainz] No respondió en', LISTENBRAINZ_TIMEOUT_MS, 'ms');
      return { state: 'timeout', httpStatus: 504 };
    }
    // Incluye el JSON inválido (SyntaxError) y las fallas de red.
    console.error('[listenbrainz] Falló el pedido:', error.name);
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
