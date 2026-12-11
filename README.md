# Gotya — portfolio de Tiago Collado

Sitio: https://tiagocollado.vercel.app

## Sobre el proyecto

Portfolio de Tiago Collado, diseñador UX/UI y desarrollador frontend. Gotya es la marca con la que trabajo como freelance: diseño sitios y productos digitales desde la definición del negocio hasta la publicación y el mantenimiento. Trabajo con empresas y clientes directos, como freelance o dentro de un equipo.

Cada caso de estudio cuenta el problema, las decisiones y el resultado. La home separa lo que hago (Skills, con los casos donde se ve cada una) de las herramientas que uso (Stack).

## Stack técnico

| | |
|---|---|
| Framework | [Astro](https://astro.build) 7.4, sitio estático con dos rutas a pedido (`/` y la API de música) |
| Lenguajes | JavaScript (`.astro`, `.js`, `.jsx`, sin TypeScript), CSS |
| Interactividad | React 19 en islas; scripts de Astro sin React para Skills y el skip link |
| Estilos | Tailwind CSS 4, con los tokens de la marca en `@theme` |
| Animación | Framer Motion 12 y Lenis 1.3 (scroll suave) |
| Idiomas | i18n de Astro: `/en/` y `/es/`, textos en `src/i18n/*.json` |
| Imágenes | `astro:assets`, optimizadas a WebP en el build |
| Tipografías | Space Grotesk, Geist y Geist Mono, servidas desde el sitio con la API de fuentes de Astro |
| Íconos | simple-icons (herramientas) y Lucide (interfaz) |
| Datos en vivo | API de ListenBrainz, detrás de un endpoint propio |
| Indexación | `@astrojs/sitemap`, `robots.txt` y `llms.txt` |
| Deploy | Vercel, con el adapter `@astrojs/vercel` |

Decisiones, con su contexto: [docs/proceso/decisiones.md](docs/proceso/decisiones.md).

## Cómo correrlo

Requisitos: Node.js 22.23.4 o superior y npm.

```sh
npm install      # dependencias
npm run dev      # desarrollo en http://localhost:4321
npm run build    # build de producción en .vercel/output/
```

El widget de música necesita `LISTENBRAINZ_USERNAME`, el usuario de
[ListenBrainz](https://listenbrainz.org) cuyas escuchas muestra: copiar
`.env.example` como `.env` y completarla. No hace falta clave. Sin ella el
sitio funciona igual y el widget muestra que la música no está disponible.

## Componentes

- **[`Skills.astro`](src/components/sections/Skills.astro)**: la interacción
  principal. Índice de cuatro skills; cada nombre es un `<button>` de
  disclosure que abre un panel con sus actividades y links a los casos donde
  se ve. Datos en [`skills.js`](src/data/skills.js).
- **[`Stack.astro`](src/components/sections/Stack.astro)** y
  **[`ToolIcon.astro`](src/components/ui/ToolIcon.astro)**: las 26
  herramientas en cuatro grupos, en una grilla de 2, 3 o 4 columnas según el
  ancho. `ToolIcon` dibuja el ícono de simple-icons o, si no existe, un
  cuadrado con iniciales. Datos en [`stack.js`](src/data/stack.js).
- **[`NowPlaying.jsx`](src/components/sections/NowPlaying.jsx)**: el widget
  de música del About (ver [Datos en vivo](#datos-en-vivo)).
- **[`InteractiveDotGrid.jsx`](src/components/ui/InteractiveDotGrid.jsx)**:
  grilla de puntos en `<canvas>` detrás del hero; los puntos se apartan del
  cursor. En táctil es CSS estático. Al pie del hero, una fila de puntos en
  CSS cae en las mismas columnas.
- **[`ProjectCard.jsx`](src/components/sections/ProjectCard.jsx)**: card de
  la grilla de proyectos. En reposo, solo la imagen; en hover, un lavado
  terracota y los datos del caso. En táctil, los datos van debajo.

## Tema claro y oscuro

- **Sin parpadeo.** Un script inline en el `<head>`
  ([`BaseLayout.astro`](src/layouts/BaseLayout.astro)) pone la clase del tema
  en `<html>` antes de pintar. Un `<script>` común de Astro es un módulo y
  corre después.
- **Preferencia.** Se guarda en `localStorage` con la clave `theme` (`dark` o
  `light`). Sin preferencia, oscuro: el HTML ya sale con `class="dark"`, así
  que sin JavaScript también.
- **Botón y pestañas.** El botón del navbar
  ([`Navbar.jsx`](src/components/ui/Navbar.jsx)) nombra la acción ("Modo
  claro" en tema oscuro). Si el tema cambia en otra pestaña, el evento
  `storage` lo aplica en esta.

## Idiomas y redirección

- **`/`** se renderiza a pedido ([`index.astro`](src/pages/index.astro)) y
  redirige con 307: a `/en/` si el primer idioma del navegador
  (`Accept-Language`) es inglés, a `/es/` en cualquier otro caso o sin header.
  Responde con `Vary: Accept-Language` para que la caché no le dé a todos la
  misma respuesta. La cuenta está en [`homeLocale.js`](src/i18n/homeLocale.js):
  `Astro.preferredLocale` compara el código entero, y `en-US` no coincide con
  `en`.
- **`defaultLocale` sigue en `en`.** Con `prefixDefaultLocale: true` los dos
  idiomas llevan prefijo, así que no decide ninguna URL: a dónde va `/` lo
  decide la página.
- **Barra final.** Con `trailingSlash: 'always'`, Vercel redirige con 308
  `/en` a `/en/`. Lenis intercepta un ancla solo si su pathname es idéntico
  al de la página: sin la barra, `/en/#projects` recargaría la página entrando
  por `/en`.
- **Textos.** `t('clave')` ([`translate.js`](src/i18n/translate.js)) lee
  `es.json` o `en.json` en el servidor, y una key que falta corta el build.
  Las islas reciben solo los textos ya traducidos.
- **Selector de idioma.** Links a la misma página en el otro idioma, con
  `hreflang`, `lang` y `aria-current`. Funcionan sin JavaScript.
- **Misma parte de la página en el otro idioma.** Al hacer click en el
  selector, [`languageScroll.js`](src/scripts/languageScroll.js) guarda en
  `sessionStorage` la sección en la que se está (un elemento con `id` y
  `data-scroll-anchor`) y cuánto se bajó dentro de ella, en proporción a su
  alto: los textos miden distinto en cada idioma. La otra página va ahí sin
  animación, también con Lenis, y borra el valor. Mientras se posiciona, un
  script inline del `<head>` oculta `<main>` para que no se vea el salto
  desde arriba; si el módulo no corre, la página se muestra a los 1,5 s,
  arriba. Sin nada guardado o si la sección no existe, abre arriba. Sin
  JavaScript, el selector es un link común.

## Navegación

- **Navbar fijo.** Proyectos, Sobre Gotya y Hablemos son anclas de la home
  (`#projects`, `#about`, `#contact`); abajo de `lg` van en un menú
  desplegable. A la derecha, idioma y tema.
- **Anclas.** Lenis las intercepta y hace el scroll suave; con movimiento
  reducido no se monta y el salto es directo. El skip link mueve el foco a
  `<main>`, y el back-to-top del footer es un ancla a `#top`.
- **Entre páginas.** Navegación de página completa con
  `@view-transition { navigation: auto; }`: fundido en Chrome, Edge y Safari,
  navegación normal en Firefox. Al pie de cada caso, "Próximo proyecto"
  recorre los casos publicados en orden y "Ver todos los proyectos" vuelve a
  la grilla.

## Datos en vivo

```
Spotify ──► ListenBrainz ──► /api/now-playing.json ──► NowPlaying (navegador)
                             función de Vercel
```

- **Origen.** Spotify está conectado directo a
  [ListenBrainz](https://listenbrainz.org), que registra lo que escucho y
  publica las escuchas de cada usuario sin pedir clave. ListenBrainz consulta
  Spotify cada tanto, así que el tema en curso puede tardar unos minutos en
  aparecer. El endpoint
  [`now-playing.json.js`](src/pages/api/now-playing.json.js) pide
  `/1/user/{usuario}/listens` y `/1/user/{usuario}/playing-now`, y devuelve
  solo título, artista, álbum, portada y fecha de cada tema. Los pedidos y
  esa forma de cada tema viven en
  [`listenBrainz.js`](src/utils/listenBrainz.js), que solo corre en el
  servidor y también arma la copia del build. El navegador nunca habla con
  ListenBrainz.
- **Configuración.** `LISTENBRAINZ_USERNAME` es una variable pública de
  servidor (`astro:env`): el usuario no es un secreto, pero solo lo leen el
  endpoint y el About, en el build, para el link al perfil. En producción va
  en las variables de entorno del proyecto de Vercel; en local, en `.env`.
- **El destacado y lo anterior.** El endpoint pide primero las últimas 6
  escuchas y, un segundo después, el tema en curso: la API pide no hacer más
  de un pedido por segundo. Devuelve 6 temas, el destacado primero. Si suena
  algo, el destacado es ese y le siguen las 5 últimas escuchas; si no, el
  destacado es la última escucha y le siguen las 5 anteriores. Si el segundo
  pedido falla, responde igual, sin "en vivo". El widget muestra el
  destacado en el vinilo y debajo "Venía sonando", numerada del 02 al 06, sin
  repetirlo. El cartel "En vivo" se ve siempre: en gris y decorativo si no
  suena nada; en terracota, con un punto que late y visible para lectores de
  pantalla si el destacado suena ahora.
- **Nombres y portadas.** Título, artista y álbum salen de lo que registró el
  reproductor (`track_metadata`), no del emparejamiento con MusicBrainz
  (`mbid_mapping`), que a veces se equivoca de tema. La portada sí sale del
  emparejamiento, de [Cover Art Archive](https://coverartarchive.org), y por
  eso se usa solo si el título y el artista coinciden, sin contar mayúsculas,
  acentos, puntuación, invitados ("feat.") ni el sufijo de remasterización.
  Va solo en el tema destacado, como etiqueta del vinilo. Sin portada, o
  mientras carga, la etiqueta es la G. El tema en curso llega sin
  emparejamiento, así que muestra la G hasta que queda registrado como
  escucha.
- **Links.** Los temas van como texto. El único link es el crédito, "vía
  ListenBrainz", al perfil público.
- **Copia del build.** Al generar el sitio, el About pide las últimas 6
  escuchas a ListenBrainz (solo `/listens`: en una página estática, "en vivo"
  no sería cierto) y las deja en la página como datos iniciales del widget.
  `/en` y
  `/es` comparten un solo pedido. El widget muestra la copia apenas carga y
  después pide el endpoint: si responde `ok`, la reemplaza; con cualquier
  otra respuesta, se queda con ella. El build nunca falla por ListenBrainz:
  el pedido se corta a los 5 s y, ante cualquier falla, avisa en el log y
  sigue sin copia.
- **Actualización y caché.** El widget pide los datos al entrar en pantalla y
  de nuevo al volver a la pestaña, si pasó más de un minuto. Las respuestas
  correctas se guardan 30 s en la CDN de Vercel
  (`s-maxage=30, stale-while-revalidate=60`): ListenBrainz recibe como mucho
  dos pedidos cada 30 s por región. Los errores no se cachean, y cada pedido a
  ListenBrainz se corta a los 5 s.
- **Límite de pedidos.** ListenBrainz informa cuántos pedidos quedan en
  `X-RateLimit-Remaining` y responde 429 al pasarse. Si después del primer
  pedido no queda ninguno, el endpoint no pide el tema en curso. Un 429
  responde `rate-limited` con 503 y sin caché, así el pedido siguiente vuelve
  a intentar. Cada pedido lleva un `User-Agent` con el nombre de la
  aplicación y la URL del sitio, como pide la documentación.
- **Respuesta.** Siempre JSON con un campo `state`:

  ```json
  { "state": "ok", "tracks": [{ "title": "…", "artist": "…", "album": "…",
    "coverUrl": "https://coverartarchive.org/release/…-250.jpg",
    "isNowPlaying": true, "playedAt": null }] }
  ```

  `coverUrl` es `null` si no hay portada confiable, y `playedAt` es `null` en
  el tema que suena. `ok` y `empty` (con `tracks: []`) responden 200. Los
  errores llevan solo `state`: `user-not-found` (502), `rate-limited` (503),
  `unavailable` (503 si ListenBrainz está caído, 502 si rechaza el pedido o
  la respuesta no se entiende), `timeout` (504) y `not-configured` (500,
  falta la variable).
- **Estados del widget.** Nunca muestra un error, ni en pantalla ni para
  lectores de pantalla.
  - Con copia del build: la copia de entrada, sin "en vivo"; la reemplaza
    solo una respuesta `ok`.
  - Sin copia, mientras carga: un esqueleto con las medidas del contenido.
    Entre el esqueleto, la copia y los datos, con o sin tema en vivo, el alto
    no cambia: 318,5 px a 1440 y 398,5 px a 375.
  - Sin copia y sin respuesta `ok` (vacío o cualquier error): el disco con
    la G y "Normalmente, acá aparece lo que escucho mientras diseño."
  - Si un refresco falla después de mostrar datos en vivo, los temas quedan
    y el cartel "En vivo" se apaga: ya no se sabe si suena.
  - Sin JavaScript, el widget no se muestra.

## Responsive y accesibilidad

- **Breakpoints** de Tailwind (`md` 768, `lg` 1024 px). Proyectos: 1 columna
  y masonry de 2 desde `md`. Stack: 2, 3 y 4 columnas. Menú desplegable abajo
  de `lg`.
- **Sin scroll horizontal** a 360, 375, 390, 768 y 1440 px, en la home y en
  un caso, medido con emulación de celular.
- **Teclado**: skip link primero; foco visible en todo, salvo en `<main>`.
  Las skills se activan con Enter o Espacio. El logo del navbar no recibe
  foco mientras está oculto.
- **Contraste**: texto chico en `--ink-muted` a 4,5:1 contra el fondo y en
  `--ink-secondary` a 7,1:1 o más; subrayado de la skill activa a 5,04:1
  (oscuro) y 3,76:1 (claro).
- **Movimiento reducido**: entradas solo con fade, grilla de puntos quieta,
  disco sin girar, punto del cartel "En vivo" fijo, cambio de skill
  instantáneo.
- **Sin JavaScript**: el contenido se ve, salvo los títulos animados (ver
  [Limitaciones y mejoras](#limitaciones-y-mejoras)), y Skills abre todos sus
  paneles.
- **Semántica**: un `<main>`, `<nav>`, `<header>` y `<footer>` por página;
  `aria-expanded` y `aria-controls` en Skills; `aria-hidden` en lo
  decorativo; listas `<ul>` y `<ol>`; ninguna imagen sin `alt`.

## Indexación

- **Sitemap** (`/sitemap-index.xml`): las páginas de `/en/` y `/es/`, cada
  una con su alternativa `hreflang`.
- **[`robots.txt`](public/robots.txt)**: permite el rastreo salvo en `/api/`
  y apunta al sitemap.
- **`/llms.txt`**: resumen del sitio para modelos de lenguaje, generado en el
  build desde los casos publicados ([`llms.txt.js`](src/pages/llms.txt.js)).
  Sigue [llmstxt.org](https://llmstxt.org), una convención propuesta.
- **`/llm.txt`**: redirige con 308 a `/llms.txt`, sin un segundo archivo.

## Proceso

En [docs/proceso/](docs/proceso/): [bitácora](docs/proceso/bitacora.md),
[decisiones](docs/proceso/decisiones.md) y
[uso de IA](docs/proceso/uso-de-ia.md).

Capturas de página entera del sitio publicado, en
[docs/proceso/capturas/](docs/proceso/capturas/):

| Página | 375 px | 768 px | 1440 px |
|---|---|---|---|
| Home | [oscuro](docs/proceso/capturas/home-375-oscuro.webp) · [claro](docs/proceso/capturas/home-375-claro.webp) | [oscuro](docs/proceso/capturas/home-768-oscuro.webp) · [claro](docs/proceso/capturas/home-768-claro.webp) | [oscuro](docs/proceso/capturas/home-1440-oscuro.webp) · [claro](docs/proceso/capturas/home-1440-claro.webp) |
| Recuérdalo | [oscuro](docs/proceso/capturas/recuerdalo-375-oscuro.webp) · [claro](docs/proceso/capturas/recuerdalo-375-claro.webp) | [oscuro](docs/proceso/capturas/recuerdalo-768-oscuro.webp) · [claro](docs/proceso/capturas/recuerdalo-768-claro.webp) | [oscuro](docs/proceso/capturas/recuerdalo-1440-oscuro.webp) · [claro](docs/proceso/capturas/recuerdalo-1440-claro.webp) |

## Cómo uso IA

Claude Code (Claude Opus 5.5) como asistente de desarrollo: migración de
componentes, verificación contra la documentación y el código de las
librerías, configuración y documentación. Las decisiones de diseño, alcance y
arquitectura y los commits son míos; la IA no abre el archivo `.env`. Reglas
del asistente en [CLAUDE.md](CLAUDE.md) y [.claude/rules/](.claude/rules/);
detalle en [docs/proceso/uso-de-ia.md](docs/proceso/uso-de-ia.md).

## Créditos y licencias

- [Astro](https://astro.build), React, Tailwind CSS, Framer Motion, Lenis y
  las integraciones de Astro: licencia MIT.
- [simple-icons](https://simpleicons.org): CC0 1.0. Las marcas pertenecen a
  sus dueños.
- [Lucide](https://lucide.dev): licencia ISC.
- [Space Grotesk](https://github.com/floriankarsten/space-grotesk),
  [Geist y Geist Mono](https://github.com/vercel/geist-font):
  [SIL Open Font License 1.1](https://openfontlicense.org).
- Datos de música de [ListenBrainz](https://listenbrainz.org), de la
  MetaBrainz Foundation, publicados bajo
  [CC0](https://creativecommons.org/publicdomain/zero/1.0/). El widget los
  acredita con un link al perfil ("vía ListenBrainz").
- Portadas de [Cover Art Archive](https://coverartarchive.org) (MetaBrainz e
  Internet Archive). No son CC0: cada portada pertenece a sus dueños.

## Limitaciones y mejoras

Limitaciones:

- Título y meta description iguales en todas las páginas, y en inglés en `/es/`; sin canonical ni `hreflang` en el HTML.
- Los títulos que entran letra por letra no se ven sin JavaScript.
- `npm audit` reporta avisos en dependencias de build del adapter de Vercel.
- La copia del widget de música tiene la edad del último deploy: si
  ListenBrainz falla, el widget muestra los temas de ese momento.

Mejoras previstas:

- SEO por página: canonical, `hreflang` en el HTML y título y descripción propios.
- Una página `/projects` con todos los casos.
- Una auditoría de Lighthouse sobre el sitio publicado.
- `stale-if-error` en la respuesta del endpoint de música, para que la CDN
  siga sirviendo la última respuesta buena si ListenBrainz falla (ver
  "`stale-if-error` evaluado y descartado por ahora" en
  [decisiones.md](docs/proceso/decisiones.md)).
