# Bitácora

Cómo se construyó el portfolio, por etapas: qué se hizo en cada una y qué
costó. Las decisiones con su porqué están en [decisiones.md](decisiones.md); las
fechas, en el historial de git.

**Qué tiene que comunicar el sitio.** Quién soy: diseñador UX/UI y
desarrollador frontend, con Gotya como marca, que trabaja con empresas y
clientes directos. Cómo pienso: cada caso de estudio cuenta el problema, las
decisiones y el resultado. Qué hago y dónde se ve: la home separa las skills,
cada una con los casos que la respaldan, de las herramientas.

**Punto de partida.** El portfolio ya existía, publicado en
[tiagocollado.vercel.app](https://tiagocollado.vercel.app), hecho con Next.js y
TypeScript. Este repositorio lo reconstruye en Astro y JavaScript. La primera
meta es la paridad: el sitio nuevo tiene que verse y comportarse igual que el
publicado, en las mismas URLs. Los cambios de diseño vienen después, sobre una
base que ya funciona.

---

## Antecedente: la versión en Next

**Qué se hizo.** El portfolio completo en inglés y castellano, con descarga
del CV. Encima, una capa de frontend creativo: scroll suave, cursor propio,
revelado de texto letra por letra, botones magnéticos, el marquee de servicios
y un bloque de cierre que une contacto y footer. Después, las imágenes: covers
del home con un barrido terracota en hover y casos de estudio armados como una
secuencia de bloques con un vocabulario de tipos de imagen.

**Qué costó.**

- **Un reset global sin `@layer` anulaba todas las utilities de espaciado de
  Tailwind v4**, sin ningún error. Es la primera regla de
  [errores conocidos del stack](../../.claude/rules/stack-traps.md).
- **Mockups con texto inventado.** Los generadores de imágenes redibujan el
  texto chico y producen palabras que no existen. Se reemplazaron por capturas
  reales del sitio de cada proyecto, y el control quedó como regla: abrir la
  imagen al 100% y leer el párrafo más chico antes de medir nada.
- **Copy que no se podía defender.** El texto de cada caso se contrastó contra
  la evidencia (el sitio publicado o el código). El caso de El Ritual del Tono
  se armó contra su repositorio: el diagrama del modelo de datos sale de los
  esquemas reales del backend. En esa revisión cerré las rutas de escritura de
  `/products`, que estaban abiertas, corregí la respuesta 404 de las rutas
  inexistentes y agregué reintento de conexión a la base de datos.

---

## Repositorio y entorno

**Qué se hizo.** Repositorio nuevo a partir de la plantilla mínima de Astro,
con `.gitignore` para Astro, Vercel y variables de entorno (solo se versiona
`.env.example`). Las reglas de diseño, de imágenes y de errores conocidos del
proyecto anterior pasaron a `.claude/rules/`, adaptadas a Astro. Un proyecto de
staging en Vercel sale de este repositorio, mientras el sitio publicado sigue
saliendo del anterior hasta el cambio, así la URL pública no se cae en el
medio.

**Qué costó.** Los archivos del proyecto anterior tenían finales de línea CRLF
y este repositorio usa LF (`.gitattributes`): los reemplazos de texto exacto
fallaban hasta normalizarlos.

---

## Base: estilos, fuentes, tema e idiomas

**Qué se hizo.** Tailwind v4 con `@tailwindcss/vite`, los tokens de marca y
los estilos globales; las tres fuentes con la API de fuentes de Astro; el
layout con metadata y Open Graph; el tema claro y oscuro; las rutas `/en` y
`/es` con el i18n nativo de Astro y una función `t()` que lee los
diccionarios. Al cambiar de idioma, la otra página abre en la misma sección y
a la misma proporción dentro de ella, en la home y en los casos; sin
JavaScript, el selector es un link común y la página abre arriba.

**Qué costó.**

- **La redirección de `/` a `/en`.** La opción `redirectToDefaultLocale`
  genera, en un build estático, una página con meta refresh de 2 segundos y un
  warning de rutas en conflicto con `src/pages/index.astro`, que es
  obligatorio. La guía de i18n no dice qué genera `/`: lo averigüé buildeando y
  leyendo el código de Astro. Quedó una redirección hecha a mano en
  `index.astro`, sin warning y con refresh de 0 segundos. Más tarde pasó a la
  configuración (ver "Datos en vivo") y al final a detectar el idioma.
- **Detectar el idioma en `/`.** `Astro.preferredLocale` compara el código
  entero: con `Accept-Language: en-US` no coincide con el locale `en` y
  devuelve `undefined`. Una función propia compara solo el idioma, y `/` pasó
  a renderizarse a pedido para responder un 307 con
  `Vary: Accept-Language`.
- **La posición al cambiar de idioma.** Los píxeles no coinciden entre
  idiomas: a 1440 px, el mismo punto de un caso cae entre 45 y 77 px más
  arriba en inglés que en castellano. Por eso se guarda la sección y la
  proporción, no el `scrollY`. Skills, Stack y los bloques del caso no tenían
  `id`; en el caso, el único era el contenedor de toda la página, y una
  proporción sobre la página entera junta el error de todos los textos de
  arriba. Ahora cada sección y cada tira de imágenes tiene el suyo.
- **El salto al cambiar de idioma.** Un módulo corre después del primer
  pintado, así que se vería la página arriba y después el salto. `<main>`
  queda oculto hasta que se posiciona: medido cuadro por cuadro, entre 2 y 4
  cuadros, y el primero visible ya está en la posición final.
- **El tema sin parpadeo.** Para que quien ya visitó el sitio conserve su
  elección, el script replica lo que hacía `next-themes` (leído en su código):
  misma clave en `localStorage`, la clase en `<html>` y `color-scheme`. Va
  inline en el `<head>`, porque los scripts que procesa Astro son módulos y
  corren después de pintar.
- **Comentarios publicados.** Lo que va adentro de un `<script is:inline>`
  sale tal cual en el HTML, comentarios incluidos. La explicación pasó a un
  comentario de Astro, que no se publica.

---

## Contenido y casos de estudio

**Qué se hizo.** Los datos de los proyectos y del stack, con el mismo copy del
sitio publicado; las 17 imágenes, idénticas a las originales (verificado con
md5); las secciones de la home y del caso de estudio como componentes `.astro`;
las páginas de los tres casos en los dos idiomas, generadas solo para los
proyectos publicados; la redirección 307 del CV.

Después de la migración se sumaron tres casos sin un sitio publicado que
capturar: Cabify · Playlist del viaje, una propuesta de rediseño; Recuérdalo,
un caso de accesibilidad para personas mayores; y miMascota, una app de salud
de mascotas hecha en equipo en una hackatón. En los tres, la tira muestra el
proceso (bocetos, user flow, card sorting, pantallas en media fidelidad) y la
paleta es el UI Kit o la guía de estilos. La barra de metadata suma un link al
prototipo navegable, y las cards y el encabezado del caso, un premio opcional.
El home pasó a mostrar las seis cards publicadas, con Recuérdalo primero y en
la única card cuadrada, y la card de Pulso Creativo pasó a ser vertical.

**Qué costó.**

- **Imágenes optimizadas dentro de las islas.** El `<Image />` de Astro no
  funciona en un componente de React. La isla recibe `src`, `srcset` y `sizes`
  generados con `getImage()` en el `.astro`. La función quedó en un módulo
  propio, porque `getImage()` rompe si llega al navegador y el módulo de
  especificaciones de imagen también lo usa la isla.
- **Versiones.** `npm install` traía versiones más nuevas de Framer Motion,
  Lucide y Simple Icons. Se fijaron las del sitio publicado, para que los
  íconos y las animaciones salgan idénticos.
- **Falsos positivos en los controles de texto.** `git grep` también busca
  adentro de los JPG, donde aparecen por azar secuencias que coinciden con
  palabras cortas. Los controles se corren con `-I`, que saltea los binarios.
- **Fondos que se fundían con el tema oscuro.** Las cinco piezas del caso de
  Cabify tenían el borde pegado a `#111110`, el fondo del tema por defecto, y
  en la página no se veía dónde terminaba cada imagen. Se rehicieron sobre
  hormigón de valor medio, que se separa de los dos temas.
- **Contenido en la zona que recorta el parallax.** En Recuérdalo, cuatro
  piezas tenían el contenido a menos de 80 px del borde, la zona segura de los
  tipos que se recortan: en el desktop más angosto se habrían cortado las
  barras de las pantallas, y el blanco de la paleta habría quedado como borde
  de la imagen. Se reexportaron con el contenido centrado y más margen. En la
  misma pasada, el hero pasó a ser la misma escena que el cover.
- **Un cover cuadrado en una card vertical.** La card recorta con
  `object-cover`, así que un cover 1:1 se escala por el alto y se dibuja a 4/3
  del ancho de la card. Con el `sizes` de las demás cards, el navegador pedía
  una variante un tercio más chica y la imagen se veía blanda. La card vertical
  tiene su propio `sizes`.
- **Medir el hueco de la masonry.** Las dos columnas se estiran al alto de la
  fila, así que comparar columnas da cero: hay que medir dónde termina la
  última card de cada una. Además, las cards entran con 32 px de
  desplazamiento que se anula al aparecer en pantalla; medido sin recorrer la
  grilla, el hueco daba 32 px de más.

---

## Capa creativa

**Qué se hizo.** Smooth scroll con Lenis, cursor propio, navbar, Hero con el
wordmark que se achica con el scroll, Contact, Footer en todas las páginas y
las animaciones de entrada de las secciones. Los textos accesibles, que en el
sitio anterior estaban fijos en castellano en las dos versiones, salen de los
diccionarios. El texto del cursor ("View" / "Ver") también.

**Qué costó.**

- **El contexto de React no cruza entre islas.** En el sitio anterior, cuatro
  contextos envolvían todo: cursor, tema, textos y movimiento reducido. Cada
  uno se resolvió distinto ([decisiones](decisiones.md#islas-y-capa-creativa)):
  el cursor lee un atributo `data-cursor` del HTML, el tema vive en la clase de
  `<html>`, cada isla recibe sus textos como props y lleva su propio
  `MotionConfig`.
- **La grilla de puntos quedaba quieta, sin ningún error.** Medía y escuchaba
  el mouse en su elemento padre. Al pasar a ser una isla aparte, su padre pasó
  a ser el envoltorio `<astro-island>`, que tiene `display: contents`: mide
  0 × 0 y no recibe eventos. Ahora toma el ancestro posicionado más cercano
  (`offsetParent`), que es la sección del Hero.
- **Anclas que recargaban la página.** Lenis intercepta un ancla solo si el
  pathname del link coincide exactamente con el de la página: entrando por
  `/en`, el link `/en/#projects` recargaba en vez de scrollear. Se resolvió con
  la barra final obligatoria en todas las URLs.
- **Animaciones de entrada sin React.** Un script de 0,4 KB
  (`src/scripts/reveal.js`) agrega una clase cuando un bloque entra en
  pantalla, y el CSS hace el fade y la subida, con los mismos tiempos y la
  misma curva que tenían en Framer Motion. La documentación de Motion no dice
  cómo traduce sus márgenes al `IntersectionObserver` ni cómo reparte las
  cascadas: lo leí en su código instalado.
- **Entradas al cargar que no animaban.** Una transición CSS solo corre si el
  navegador ya pintó el estado de partida, y el script puede ejecutarse antes
  del primer cuadro. Esas entradas esperan dos `requestAnimationFrame`.
- **Movimiento reducido.** Framer, con `reducedMotion="user"`, anula los
  transforms pero conserva el fade de opacidad; un comentario del sitio
  anterior decía que anulaba todo. Las entradas en CSS replican el
  comportamiento real, y para eso le ganan por especificidad a la regla global
  que deja todas las transiciones en 0,01 ms.
- **Un hover que pisaba una entrada.** El link de volver del caso tiene
  `transition-all` para su hover, que reemplazaría la transición de entrada.
  La entrada va en el elemento que lo envuelve.
- **Un carácter invisible.** El espacio duro del claim del About era un
  carácter literal que al leer el archivo no se distingue de un espacio común,
  y llegó a confundirse con un bug. Pasó a una constante con nombre
  (`NO_BREAK_SPACE`) definida con su secuencia de escape.
- **El cursor aparecía en la esquina al cargar cada página.** Su posición
  arranca en (0, 0) hasta el primer movimiento del mouse. En el sitio anterior
  la navegación era del lado del cliente y el cursor persistía entre páginas,
  así que no se notaba; con navegación de página completa pasa en cada carga.
  Ahora no se dibuja hasta el primer movimiento, y ese primer movimiento lo
  ubica sin animar, en vez de hacerlo viajar desde la esquina.

---

## Datos en vivo

**Qué se hizo.** El adapter de Vercel, con el sitio todavía estático salvo una
ruta; las variables de entorno validadas con `astro:env`; el endpoint
`/api/now-playing.json`, que pide lo que estoy escuchando y lo devuelve
normalizado, con un estado para cada error y caché en la CDN; y el widget en
el About, con sus estados. Las dos redirecciones del sitio (`/` y el CV)
pasaron a ser HTTP reales desde la configuración de Astro.

El widget pasó por pestañas y por un tocadiscos con selección, y quedó
pasivo: un vinilo dibujado en SVG, arriba el tema que suena o el último y
abajo la lista. El disco gira siempre, como ambiente, y un cartel "En vivo"
dice si estoy escuchando. La interacción principal del sitio pasó a Skills
(ver "Home: Skills, Stack e indexación"). El porqué de cada paso está en
[decisiones.md](decisiones.md): "De pestañas a tocadiscos", "El widget queda
pasivo", "El disco gira siempre" y "Sin detalle por tema".

**De Last.fm a ListenBrainz.** El widget empezó con la API de Last.fm. Cuando
pasó a exigir una suscripción paga (el endpoint respondía su error 33), se
migró a ListenBrainz, que se lee sin clave. El endpoint conservó la forma de
la respuesta y los estados; salieron la clave secreta y el estado de perfil
privado. El tema destacado ganó la portada, como etiqueta del vinilo, y los
temas pasaron a texto: el único link es el crédito, al perfil público.

**Sin mensajes de error.** En una presentación en vivo, el pedido a
ListenBrainz falló y el widget mostró su mensaje de error. Ahora el build
deja en la página una copia de las últimas escuchas, el widget la muestra de
entrada y solo la reemplaza una respuesta correcta del endpoint. Sin copia,
muestra el disco con una frase neutra en vez del error. La lógica de
ListenBrainz pasó a `src/utils/listenBrainz.js`, compartida por el endpoint y
el build. El porqué está en [decisiones.md](decisiones.md): "El widget de
música nunca muestra un error" y "`stale-if-error` evaluado y descartado por
ahora".

**El destacado no se repite.** La lista "Últimos 5" empezaba por el mismo
tema del vinilo. Pasó a ser "Venía sonando": los cinco temas anteriores al
destacado, numerados del 02 al 06. El endpoint y la copia del build piden 6
escuchas en vez de 5, sin sumar pedidos. Salió el ecualizador, que marcaba la
fila repetida. Sin él, el estado en vivo quedaba dicho solo por el color del
cartel, así que el cartel prendido suma un punto que late. El porqué está en
[decisiones.md](decisiones.md): "El destacado no se repite en la lista" y
"Un punto que late en el cartel prendido".

**Qué costó.**

- **`vercel.json` dejó de ser confiable.** Con el adapter, el build le pasa a
  Vercel la configuración de rutas ya armada, y el código del adapter muestra
  que la arma solo desde `astro.config.mjs`: no copia los `redirects` de
  `vercel.json`. La documentación de Vercel no dice si igual los aplica. En
  vez de depender de eso, la redirección del CV y la barra final pasaron a la
  configuración de Astro, y `vercel.json` se eliminó. Verificado en staging:
  `/en` da 308, el CV da 307.
- **`/` seguía siendo un meta refresh.** `index.astro` es una página
  prerenderizada y el adapter no cambia eso. Una regla de `redirects` para `/`
  da un 307 real, pero contradice la documentación, que dice que la página
  gana. Lo comprobé buildeando: el adapter escribe la regla y Astro deja de
  generar la página. Como no está documentado, la configuración generada se
  revisa después de cada actualización (ver "Cómo se verifica").
- **Una variable obligatoria rompe el endpoint sin explicación.** Astro valida
  las variables al importarlas: si falta, el módulo falla al cargar y la
  respuesta es un 500 genérico. La variable es opcional y el endpoint chequea
  que esté, para responder `not-configured`.
- **Un emparejamiento equivocado.** Cada escucha de ListenBrainz trae lo que
  registró el reproductor y un emparejamiento con MusicBrainz, que es de donde
  sale la portada. El emparejamiento a veces se equivoca: "Drake – Sticky"
  quedó como "Adam Drake – Up Sticks". Los nombres salen siempre de lo
  registrado, y la portada se usa solo si título y artista coinciden; sobre
  las últimas 50 escuchas, 45 pasan.
- **Dos pedidos y un límite de uno por segundo.** El tema en curso y las
  escuchas son dos endpoints, y la documentación pide no pasar de un pedido
  por segundo y mandar un `User-Agent` con un contacto. El endpoint espera un
  segundo entre los dos y, si el segundo falla, responde igual sin "en vivo".
- **Escuchas que llegaban tarde.** Al principio las escuchas llegaban a
  ListenBrainz importadas: comparando cuándo sonó cada tema con cuándo entró,
  tardaban entre 2 y 4 horas, y sin tema en curso, así que "En vivo" no se
  prendía. Se resolvió conectando Spotify directo a ListenBrainz. El tema en
  curso llega sin emparejamiento con MusicBrainz, así que no trae portada
  hasta que queda registrado como escucha.
- **Una portada que tarda.** Cover Art Archive redirige a Internet Archive, y
  la imagen tardó entre 1,5 y 4,4 segundos. La G queda debajo y la portada
  entra con un fundido cuando carga; si falla, queda la G.
- **Probar cada estado sin romper nada.** Para forzar los errores de la API,
  el tiempo agotado y las respuestas inesperadas, el servidor de desarrollo
  cargó un reemplazo de `fetch`, fuera del repositorio, que intercepta solo
  los pedidos a la API de música. Así se probó cada caso sin tocar el código
  del endpoint.
- **Un alto que cambia sin saltos.** El widget cambia de alto entre estados.
  CSS no anima desde ni hacia `auto`: un `ResizeObserver` mide el contenido,
  el alto se pasa en píxeles y la primera medida se aplica sin animar. El
  esqueleto de carga tenía que medir lo mismo que el caso común, y medía
  4,5 px menos: la barra que reemplaza al rótulo de la lista medía 12 px y la
  línea del rótulo, 16,5. Con la transición, el salto no se notaba; midiendo
  en Chrome headless, sí. La barra pasó a ir dentro de una línea con las
  clases del rótulo.
- **Diseñar para el caso común.** Las pestañas giraban alrededor de "sonando
  ahora", que casi nunca pasa cuando alguien entra, y la selección del
  tocadiscos no mostraba nada que la lista no tuviera. Las dos cosas se
  vieron recién con el widget construido, y salieron.
- **Un disco que nunca se pausó.** `motion-safe:animate-spin-record` es el
  shorthand `animation` dentro de un `@media`: sale después en el CSS y
  resetea el `animation-play-state` que tenía que pausarlo. El build pasó y
  las pruebas en jsdom miraban las clases, no el efecto: se vio en el
  navegador. Quedó en las trampas del stack.
- **Un widget que le ganaba al texto.** Empujaba el texto del About y
  competía con su eyebrow. Pasó a ir después de la firma y, en escritorio, en
  posición absoluta, alineado abajo con ella. Se midió en Chrome headless que
  entrara en el alto del copy sin pegarse al claim.
- **El "·" suelto.** En la lista, cuando el título se cortaba, el separador
  entre título y artista quedaba solo al final. Ahora el separador va adentro
  del bloque del artista, y la línea usa `flex-wrap` con el alto de una sola
  línea y `overflow-hidden`: el artista entra entero al lado del título o baja
  a una segunda línea que no se ve, y se lleva el separador.
- **Probar la isla sin navegador.** Para recorrer cada estado, la isla real se
  montó en jsdom, instalado fuera del repositorio, con respuestas falsas del
  endpoint. **Límite**: jsdom no aplica CSS, así que estas pruebas confirman
  qué clases tiene cada elemento, no qué hace la cascada. Lo que depende del
  orden de las reglas se revisa en el CSS del build y en el navegador.
- **El error no venía de donde parecía.** El mensaje de error se atribuyó a
  la conexión entre Spotify y ListenBrainz, pero si esa conexión se corta,
  ListenBrainz sigue devolviendo las escuchas anteriores y el widget las
  muestra sin errores. El mensaje solo podía salir de un pedido fallido a la
  API o de la red del navegador. La solución cubre todos los casos igual.
- **Un build que no puede depender de una API externa.** La copia se pide
  mientras se genera el About, y una API caída no puede frenar un deploy. El
  pedido tiene el mismo tope de 5 s que el endpoint y cualquier falla se
  convierte en "sin copia", con un aviso en el log. Para probarlo, el mismo
  reemplazo de `fetch` se cargó en el build con `NODE_OPTIONS=--import`: con
  la red caída, demora, 404, 429, 500, JSON roto, respuesta sin datos y lista
  vacía, el build terminó bien, sin copia y con un solo pedido para los dos
  idiomas.
- **Una isla que no se hidrataba en la prueba.** `client:visible` hidrata
  cuando el widget entra en pantalla. Con una ventana de 6000 px de alto, el
  hero (`min-h-screen`) la ocupaba entera y el widget nunca entraba, así que
  la primera pasada daba la copia en todos los casos, incluso con respuesta
  correcta. Se corrigió con una ventana normal y scroll hasta el widget, y la
  prueba ahora verifica que la isla se haya hidratado antes de mirar nada.

---

## Paso a producción

**Qué se hizo.** El proyecto de Vercel que sirve
[tiagocollado.vercel.app](https://tiagocollado.vercel.app) dejó de construir el
repositorio de la versión en Next y pasó a construir este. La URL, las rutas y
la redirección del CV quedaron iguales. Con `curl -I` sobre producción: `/`
daba 307 a `/en/` (hoy elige el idioma, ver "Base"); `/en`, `/es` y los tres casos en los dos idiomas, sin barra, dan
308 a su versión con barra, que da 200; el CV da 307 a Drive; el proyecto que
salió del portfolio y una URL inexistente dan 404; y el endpoint de música
responde `X-Vercel-Cache: HIT` en el segundo pedido.

**Cómo se evitó que la URL quedara caída.**

- **Las variables antes que el código.** Las variables del widget de música
  se cargaron en el proyecto de producción antes de conectarlo a este
  repositorio. Sin ellas el sitio no se rompe (el endpoint responde
  `not-configured`), pero el widget habría salido vacío en el primer deploy.
- **El framework del proyecto.** El preset de Vercel pasó de Next.js a Astro,
  para que el build que corre sea el de este repositorio y no el de la versión
  anterior.
- **El cambio de repositorio.** El dominio pertenece al proyecto de Vercel, no
  al repositorio: reconectar el proyecto no lo toca.
- **Deploy atómico.** Vercel no mueve el dominio al deployment nuevo hasta que
  termina de construirse. Mientras corría el build, la URL siguió sirviendo la
  versión en Next. El primer deploy se disparó con un commit vacío.
- **Rollback disponible.** Los deployments de la versión en Next siguen en el
  proyecto: volver atrás es promover el último a producción, sin construir
  nada. Por eso no se borran hasta confirmar que producción está estable.

**Qué costó.** Un detalle que confunde al leer los headers: el endpoint
manda `s-maxage`, pero el navegador recibe solo `Cache-Control: public`.
Vercel consume esa directiva en su CDN y no la reenvía. Lo que prueba que la
caché funciona es el `HIT` del segundo pedido, no el header que llega.

---

## Home: Skills, Stack e indexación

**Qué se hizo.**

- **Indexación.** Un sitemap con alternativas `hreflang` entre `/en/` y
  `/es/`, que deja afuera `/`, la API y la redirección del CV; un
  `robots.txt` que permite el rastreo salvo en la API y apunta al sitemap; y
  un `/llms.txt` que se arma en el build desde los casos publicados. En
  producción, las tres rutas responden 200 sin barra final. `/llm.txt`
  redirige con 308 a `/llms.txt`.
- **El corte entre el hero y Proyectos.** Salió el marquee de servicios, con
  sus textos. En su lugar va una fila de puntos al pie del hero: la grilla
  condensada en una línea, en CSS, que queda visible cuando la grilla se
  apaga al scrollear. Sus columnas coinciden con las del canvas.
- **Skills y Stack, separados.** Antes de diseñar, una tabla de evidencia
  armada solo con el contenido de los casos: para cada skill candidata, en
  qué casos aparece, con qué métodos y con qué cita. Con esa tabla, Branding
  salió y Strategy se reformuló como Product Thinking. Skills quedó entre
  About y Stack: un índice de cuatro skills y un panel con las actividades de
  la activa y links a los casos donde se ve. Es la interacción principal del
  sitio. Stack quedó solo con herramientas, en cuatro grupos; los conceptos
  que tenía pasaron a Skills.
- **Stack, de carrusel a grilla.** Primero se rehízo como carrusel, con un
  botón de pausa. Después pasó a una grilla quieta por grupo, con el ícono de
  cada herramienta.
- **La grilla de puntos con movimiento reducido**, que quedaba vacía, ahora
  se dibuja quieta y se redibuja en cada cambio de tamaño y de tema.
- **La card cuadrada en celular.** La de Recuérdalo pasa a 4:3 en celular,
  como las demás, y sigue cuadrada desde `md`.
- **Contraste de `--ink-muted`.** Sube a 4,5:1 contra el fondo en los dos
  temas, con el mismo tono; lo decorativo que lo usaba pasa a `--ink-subtle`,
  con el valor de antes.
- **El logo del navbar, fuera del foco mientras no se ve.** En la home
  arranca invisible y recibía el foco de teclado; ahora lleva `inert` hasta
  que aparece.
- **Links que abren en pestaña nueva.** Los de la barra de metadata, los de
  Contact y los del widget lo anuncian a los lectores de pantalla, todos con
  el mismo texto.

**Qué costó.**

- **El carrusel rompía la página en celular.** La pista medía más de 6000 px
  y nada la recortaba. En escritorio no se veía, porque `html` tiene
  `overflow-x: hidden`, pero en celular el navegador agrandaba el layout
  viewport a 1500 px, el header fijo se estiraba con él y el botón del menú
  quedaba fuera de la pantalla. La verificación en producción se había hecho
  solo en escritorio; apareció al medir a 375 px con emulación de celular.
  El Stack pasó a grilla, y la verificación de anchos ahora compara el ancho
  del documento con el del viewport.
- **La grilla de puntos vacía con movimiento reducido.** El canvas dibujaba
  un frame y el primer aviso del `ResizeObserver` lo borraba, porque cambiar
  el tamaño de un canvas lo limpia. Se confirmó contra la versión anterior:
  cero píxeles pintados, al cargar y después de un resize.
- **Alinear la fila de puntos con el canvas.** El canvas reparte las columnas
  centradas con `Math.ceil`; la fila hace la misma cuenta en CSS con
  `round(up, …)`. En horizontal coinciden a medio píxel; en vertical no
  quedan alineadas.
- **El subrayado de la skill activa.** El terracota de la marca da 2,92:1
  contra el fondo claro, y un indicador de estado necesita 3:1. En el tema
  claro el subrayado usa el terracota de hover (3,76:1).
- **Tipos en el editor.** En el frontmatter de un `.astro`, el editor aplica
  TypeScript e ignora las anotaciones JSDoc. Los errores de "any implícito"
  se resolvieron escribiendo el código de forma que los tipos se deduzcan
  solos.

---

## Cómo se verifica

En cada etapa, antes de commitear:

- `npm run build` sin errores ni warnings, y ningún `.ts` en `src/`.
- Sobre el HTML generado, no sobre el código: un `<main>`, un `<nav>`, un
  `<header>` y un `<footer role="contentinfo">` por página; `id="top"` en cada
  página con back-to-top; el outline de headings sin saltos; ninguna imagen
  sin `alt`.
- Que las islas reciban solo los textos y datos que muestran: ningún texto de
  otros proyectos ni de otros idiomas viaja al navegador.
- Un control de secretos y otro de palabras que no corresponden al
  repositorio, los dos con `git grep -I`.
- En producción, con `curl -I`: `/` da 307 a `/en/` con
  `Accept-Language: en-US` y a `/es/` con `es-AR`, con `fr` o sin header,
  siempre con `Vary: Accept-Language`; `/en` y las páginas de caso sin barra
  dan 308 a su versión con barra, `/tiago-collado-cv.pdf` da 307 al CV,
  `/llm.txt` da 308 a `/llms.txt`, una
  URL inexistente da 404 y el endpoint responde con `X-Vercel-Cache: HIT` en
  el segundo pedido. Las pruebas de `/` se repiten después de actualizar
  Astro o el adapter de Vercel.
- Los estados del widget de música, de punta a punta: el servidor de
  desarrollo con un reemplazo de `fetch` (fuera del repositorio) que simula
  cada respuesta de ListenBrainz, y la home en Chrome headless en los dos
  idiomas y los dos temas, a 375 y 1440 px. Se revisan el estado de cada
  respuesta, la portada (con, sin y rota), el cartel "En vivo", que el único
  link sea el del crédito y que el endpoint espere un segundo entre sus dos
  pedidos. El layout (por ejemplo, que el widget no supere al texto del
  About) también se mide en Chrome headless.
- Que el widget nunca muestre un error: el build con el reemplazo de `fetch`
  en cada falla de ListenBrainz (tiene que terminar bien y sin copia), y el
  build servido con un endpoint falso que responde cada estado, la red caída,
  JSON roto o nunca responde, **con copia y sin copia**. En Chrome headless,
  por DevTools Protocol: que la isla se haya hidratado, qué texto se ve, que
  no haya texto de error en el HTML del widget ni en el árbol de
  accesibilidad, que el destacado no se repita en la lista, el cartel "En
  vivo" (en el árbol de accesibilidad solo con tema en vivo, y el punto
  animado, o fijo con movimiento reducido) y que
  el alto de la card no cambie entre el esqueleto, la copia y los datos, con
  y sin tema en vivo.
- El cambio de idioma, en Chrome headless manejado por DevTools Protocol, con
  click real en el selector: desde Skills, Stack y la mitad de Proyectos en
  la home y desde la mitad de un caso, en ida y vuelta, a 375 y 1440 px, con
  y sin movimiento reducido. La sección y la proporción tienen que coincidir,
  el primer cuadro con `<main>` visible tiene que estar en la posición final
  y la clave de `sessionStorage` tiene que quedar borrada. Además: una
  sección que no existe, nada guardado, ctrl+click, sin JavaScript y con el
  módulo bloqueado.
- Las imágenes de un caso nuevo, antes de cablearlas: leídas al 100% (el texto
  de las pantallas tiene que ser real), con el borde medido contra los dos
  fondos y el contenido fuera de la zona que recorta el parallax. El copy, con
  la pasada de hechos de la skill de auditoría contra su fuente.
- Los anchos, con emulación de celular y no achicando la ventana: a 360, 375,
  390, 768 y 1440 px, en la home y en un caso, el ancho del documento tiene
  que ser igual al del viewport y el botón del menú tiene que verse y abrir
  el menú.
- Los contrastes, calculados con la fórmula de WCAG sobre los valores de los
  tokens, no estimados a ojo.
- JavaScript por página, con gzip: ~137 KB en la home y ~128 KB en un caso de
  estudio. React y Framer Motion son ~106 KB de eso y los comparten todas las
  islas; el widget de música suma 2,6 KB.

## Abierto

- **Probar en el navegador** todo lo interactivo (cursor, menú, tema,
  wordmark, parallax, grilla de puntos, entradas, copiado del mail,
  back-to-top, widget de música), en los dos idiomas, con movimiento
  reducido y en táctil.
- **El crédito del widget sobre la card en tema oscuro.** "vía ListenBrainz" va
  en `--ink-muted` sobre la superficie de la card, y ahí da 4,10:1; contra el
  fondo de la página sí llega a 4,5:1.
- **Títulos sin JavaScript.** Los títulos que entran letra por letra salen del
  servidor con cada letra en opacidad 0, así que sin JavaScript no se ven
  (los lectores de pantalla sí los leen). Pasaba igual en el sitio anterior.
  Los demás bloques animados ya se muestran sin JavaScript.
