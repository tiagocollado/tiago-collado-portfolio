import { LISTENBRAINZ_USERNAME } from 'astro:env/server';
import { TRACKS_IN_LIST, fetchPlayingNow, fetchRecentListens } from '../../utils/listenBrainz.js';

/*
 * Seis temas según ListenBrainz: el destacado primero y, después, los cinco
 * de la lista. Corre a pedido, como "/". Siempre responde JSON con `state`:
 * ok, empty, user-not-found, not-configured, rate-limited, timeout o
 * unavailable. Los pedidos y la forma de cada tema están en
 * src/utils/listenBrainz.js, que también usa la copia del build.
 */
export const prerender = false;

// La documentación pide no hacer más de un pedido por segundo. El endpoint
// hace dos (las escuchas y lo que suena), así que espera entre uno y otro.
const PAUSE_BETWEEN_REQUESTS_MS = 1000;

// La CDN de Vercel guarda la respuesta 30 s: ListenBrainz recibe como mucho
// dos pedidos cada 30 s por región, con cualquier cantidad de visitas. Los
// errores no se guardan, así el próximo pedido vuelve a intentar.
const CACHE_SUCCESS = 'public, s-maxage=30, stale-while-revalidate=60';
const CACHE_ERROR = 'no-store';

export async function GET() {
  if (!LISTENBRAINZ_USERNAME) {
    return errorResponse('not-configured', 500);
  }

  // Las escuchas son lo principal: si fallan, responde el error y el widget
  // se queda con lo que tenga (la copia del build o la frase sin datos).
  const listens = await fetchRecentListens(LISTENBRAINZ_USERNAME);
  if (listens.state) {
    return errorResponse(listens.state, listens.httpStatus);
  }

  // Lo que suena es un extra: si falla, se muestran las escuchas sin "en vivo".
  // Si ya no quedan pedidos en la ventana del límite, ni se intenta.
  let playingNow = null;
  if (listens.remainingRequests !== 0) {
    await wait(PAUSE_BETWEEN_REQUESTS_MS);
    playingNow = await fetchPlayingNow(LISTENBRAINZ_USERNAME);
  }

  // Con tema en vivo, el destacado es el que suena y la lista, las cinco
  // últimas escuchas. Sin él, las seis escuchas ya vienen en ese orden: la
  // última es el destacado y las otras cinco, la lista.
  const tracks = playingNow ? [playingNow, ...listens.tracks.slice(0, TRACKS_IN_LIST)] : listens.tracks;

  const body = tracks.length > 0 ? { state: 'ok', tracks } : { state: 'empty', tracks: [] };
  return Response.json(body, { headers: { 'Cache-Control': CACHE_SUCCESS } });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function errorResponse(state, httpStatus) {
  return Response.json({ state }, { status: httpStatus, headers: { 'Cache-Control': CACHE_ERROR } });
}
