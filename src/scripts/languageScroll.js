import { scrollInstantlyTo } from './smoothScroll.js';

/*
 * Al cambiar de idioma, la página del otro idioma abre en la misma parte.
 *
 * Los textos cambian de largo entre idiomas, así que no se guardan píxeles:
 * se guarda la sección (un elemento con id y data-scroll-anchor) y cuánto se
 * bajó dentro de ella, en proporción a su alto. Con JavaScript desactivado
 * el selector es un link común y la página abre arriba.
 *
 * El script inline del <head> (BaseLayout.astro) oculta <main> si hay una
 * posición pendiente para la ruta, para que no se vea la página arriba y
 * después el salto. Usa la misma clave y el mismo atributo que acá.
 */
const STORAGE_KEY = 'language-scroll';
const HIDDEN_WHILE_RESTORING = 'data-restoring-scroll';

// offsetTop y no getBoundingClientRect: las entradas animadas (data-reveal)
// arrancan desplazadas con transform, y getBoundingClientRect lo sumaría.
function documentTop(element) {
  let top = 0;
  for (let node = element; node instanceof HTMLElement; node = node.offsetParent) {
    top += node.offsetTop;
  }
  return top;
}

// La sección que empieza más cerca por arriba del borde superior de la ventana.
function findSectionAtScroll() {
  let closest = null;
  for (const element of document.querySelectorAll('[data-scroll-anchor][id]')) {
    if (!(element instanceof HTMLElement) || element.offsetHeight === 0) continue;
    const top = documentTop(element);
    if (top <= window.scrollY && (!closest || top >= closest.top)) {
      closest = { element, top };
    }
  }
  return closest;
}

function isPlainLeftClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

// Por delegación: el selector vive en la isla del Navbar, y así el click se
// registra aunque la isla todavía no haya hidratado. Ctrl+click y similares
// abren otra pestaña y no guardan nada.
function rememberScrollOnLanguageChange() {
  document.addEventListener('click', (event) => {
    if (!isPlainLeftClick(event) || !(event.target instanceof Element)) return;
    const link = event.target.closest('a[data-language-link]');
    if (!(link instanceof HTMLAnchorElement) || link.getAttribute('aria-current') === 'page') return;

    const section = findSectionAtScroll();
    if (!section) return;

    const position = {
      path: new URL(link.href).pathname,
      id: section.element.id,
      progress: (window.scrollY - section.top) / section.element.offsetHeight,
    };
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    } catch {
      // Sin sessionStorage, la otra página abre arriba, como un link común.
    }
  });
}

function takeSavedPosition() {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

async function restoreScrollAfterLanguageChange() {
  const root = document.documentElement;
  const saved = takeSavedPosition();

  // Sin el atributo no hay nada pendiente para esta ruta, o el script del
  // <head> ya mostró la página por tiempo: posicionarla ahora sería el salto.
  if (!saved || saved.path !== window.location.pathname || !root.hasAttribute(HIDDEN_WHILE_RESTORING)) {
    root.removeAttribute(HIDDEN_WHILE_RESTORING);
    return;
  }

  // Con la fuente de reemplazo, los textos miden distinto que con la final.
  await document.fonts.ready;

  const section = document.getElementById(saved.id);
  const isValid = section?.hasAttribute('data-scroll-anchor') && Number.isFinite(saved.progress);
  if (section && isValid && root.hasAttribute(HIDDEN_WHILE_RESTORING)) {
    scrollInstantlyTo(documentTop(section) + saved.progress * section.offsetHeight);
  }
  root.removeAttribute(HIDDEN_WHILE_RESTORING);
}

rememberScrollOnLanguageChange();
restoreScrollAfterLanguageChange();
