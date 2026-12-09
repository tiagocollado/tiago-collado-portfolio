// @ts-check
import { defineConfig, envField, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

// https://astro.build/config
export default defineConfig({
  site: 'https://tiagocollado.vercel.app',

  // El sitio sigue siendo estático (output 'static' es el default): todas
  // las páginas se generan en el build. El adapter solo hace falta para las
  // dos rutas que se ejecutan a pedido y llevan `export const prerender =
  // false`: "/" (elige el idioma según el navegador) y /api/now-playing.json.
  adapter: vercel(),

  // Todas las URLs de páginas terminan en "/" (/en/, /en/projects/x/), igual
  // que las carpetas que genera el build (build.format: 'directory') y que
  // los links que arma getRelativeLocaleUrl. Rige en el servidor de dev; en
  // producción, el adapter de Vercel traduce esta opción a la configuración
  // de rutas del deploy, que redirige /en a /en/ con un 308.
  trailingSlash: 'always',

  // Redirecciones HTTP reales: el adapter las escribe en la configuración de
  // rutas de Vercel. Un 301 o un 308 queda guardado en el navegador y después
  // no se puede cambiar, así que solo es permanente la que no va a cambiar
  // nunca. La de "/" no está acá porque depende del idioma del navegador: la
  // hace src/pages/index.astro.
  redirects: {
    // El CV vive en Google Drive y no entra al repo. Temporal: el destino
    // puede cambiar.
    '/tiago-collado-cv.pdf': {
      status: 307,
      destination:
        'https://drive.google.com/file/d/19FWiqwOhMsQw0O8YDWqDSPAlvMvX5DOo/view?usp=sharing',
    },
    // "llm.txt" es una variante frecuente del nombre de la convención. El
    // archivo es uno solo, /llms.txt, generado por src/pages/llms.txt.js.
    '/llm.txt': {
      status: 308,
      destination: '/llms.txt',
    },
  },

  // Variables de entorno validadas por Astro (astro:env). Las dos son de
  // servidor: solo las lee el endpoint, nunca llegan al navegador.
  env: {
    schema: {
      // Secreta: Astro no la escribe en el código generado; se lee del
      // entorno cuando el endpoint se ejecuta. Es opcional para que, si
      // falta, el endpoint responda un estado claro en vez de romper al
      // importar el módulo (Astro valida las secretas al importarlas).
      LASTFM_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Pública de servidor: el usuario de Last.fm no es un secreto (su
      // perfil es público), pero tampoco hace falta mandarlo al navegador.
      LASTFM_USERNAME: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },

  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'en',
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },

  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-geist-sans',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      weights: ['100 900'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['monospace'],
    },
    {
      provider: fontProviders.google(),
      name: 'Space Grotesk',
      cssVariable: '--font-space-grotesk',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [
    react(),
    sitemap({
      // Cada URL lleva sus alternativas hreflang: /en/x/ apunta a /es/x/ y al revés.
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', es: 'es' },
      },
      // Solo entran las páginas de /en/ y /es/. Así quedan afuera "/" (que
      // redirige a /en/ o a /es/ según el navegador), el endpoint de /api/ y
      // la redirección del CV. Los proyectos con published: false no llegan
      // acá: no generan página.
      filter: (page) => /^\/(en|es)\//.test(new URL(page).pathname),
    }),
  ],
});