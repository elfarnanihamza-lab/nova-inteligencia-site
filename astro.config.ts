import path from 'path';
import { fileURLToPath } from 'url';

import { defineConfig, fontProviders } from 'astro/config';

import { unified } from '@astrojs/markdown-remark';

import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import partytown from '@astrojs/partytown';
import icon from 'astro-icon';
import compress from 'astro-compress';
import type { AstroIntegration } from 'astro';

import astrowind, { isDemoBuild } from './vendor/integration';

import { readingTimeRemarkPlugin, responsiveTablesRehypePlugin } from './src/utils/frontmatter';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const hasExternalScripts = false;
const whenExternalScripts = (items: (() => AstroIntegration) | (() => AstroIntegration)[] = []) =>
  hasExternalScripts ? (Array.isArray(items) ? items.map((item) => item()) : [items()]) : [];

export default defineConfig({
  output: 'static',

  // Anciennes formations : redirection vers les fiches actuelles ou le catalogue. Sur un hébergement statique
  // (GitHub Pages), Astro génère une page de redirection immédiate avec balise canonique (pas de code HTTP 301).
  redirects: {
    '/formations/level-1-ai-foundations': '/formations/maitriser-claude-chatgpt',
    '/formations/level-2-ai-productivity-automation': '/formations/agents-ia-automatisation-n8n-make-claude',
    '/formations/level-3-ai-professional-workflows': '/formations/agents-ia-automatisation-n8n-make-claude',
    // Formations retirées du catalogue (IA + Métier, Parcours digital, deux programmes d'entrepreneuriat)
    '/formations/level-1-fondamentaux-ia-metier': '/formations/maitriser-claude-chatgpt',
    '/formations/level-2-ia-metier-techniques-avancees': '/formations/agents-ia-automatisation-n8n-make-claude',
    '/formations/level-3-ai-metier-professionnel': '/formations/agents-ia-automatisation-n8n-make-claude',
    '/formations/nova-digital-master-program': '/formations',
    '/formations/formation-entrepreneuriale-developpement-competences': '/formations',
    '/formations/de-l-idee-au-projet': '/formations',
  },

  // Prefetch links as they enter the viewport for snappier navigations
  // (works together with <ClientRouter />, which enables prefetch by default).
  // Préchargement au survol / focus : navigation instantanée sans alourdir le chargement initial.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },

  // Native Fonts API: self-hosts + subsets + preloads fonts and generates
  // metric-adjusted fallbacks. Injected via <Font /> in Layout.astro and
  // consumed through the `--font-inter` / `--font-space-grotesk` CSS variables in CustomStyles.astro.
  // Inter : corps de texte (inchangé). Space Grotesk : grands titres éditoriaux (refonte identité Nova 2026,
  // recommandé par la skill ui-ux-pro-max pour les produits IA — « tech, startup, modern, futuristic »).
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Manrope',
      cssVariable: '--font-manrope',
      weights: ['400 800'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
  ],

  integrations: [
    // Pages en noindex (mentions légales, confidentialité, étiquettes du blog) exclues du sitemap
    // Démo (PUBLIC_DEMO_MODE=true) : pas de sitemap, pour ne pas promouvoir les URL de prévisualisation.
    ...(isDemoBuild()
      ? []
      : [
          sitemap({
            filter: (page) => !/\/(mentions-legales|politique-de-confidentialite|offre|tag|categorie)(\/|$)/.test(page),
          }),
        ]),
    mdx(),
    icon({
      // Local SVG icons (used as <Icon name="file-name" />) live next to the other assets.
      iconDir: 'src/assets/icons',
      include: {
        tabler: ['*'],
        'flat-color-icons': [
          'template',
          'gallery',
          'approval',
          'document',
          'advertising',
          'currency-exchange',
          'voice-presentation',
          'business-contact',
          'database',
        ],
      },
    }),

    ...whenExternalScripts(() =>
      partytown({
        config: { forward: ['dataLayer.push'] },
      })
    ),

    compress({
      // csso off on purpose: its parser doesn't understand the media range
      // syntax Tailwind v4 emits for breakpoints (`@media (width>=48rem)`) and
      // silently drops every one of those blocks — the site then renders as if
      // all `md:`/`lg:` classes were missing. lightningcss parses it correctly.
      CSS: { csso: false, lightningcss: { minify: true } },
      HTML: {
        'html-minifier-terser': {
          removeAttributeQuotes: false,
        },
      },
      Image: false,
      JavaScript: true,
      SVG: false,
      Logger: 1,
    }),

    astrowind({
      config: './src/config.yaml',
    }),
  ],

  image: {
    // Astro's default Sharp service handles local images.
    //
    // Most remote CDN images (Unsplash, Cloudinary, Imgix…) are routed by
    // src/components/common/Image.astro through `unpic`, which rewrites the
    // URL with CDN-side query parameters and serves it straight from the
    // provider — Astro never downloads it, so they don't need to be listed.
    //
    // `domains` only matters for remote URLs that fall through to Astro's
    // native <Image /> (i.e. providers Unpic can't detect, like Pixabay).
    // Listed entries are authorized to be processed by Sharp.
    // Unsplash is listed so post covers can be rendered as real 1200×626 Open Graph images.
    domains: ['cdn.pixabay.com', 'images.unsplash.com'],

    // Emit responsive styles for the native <Image layout=…> used by
    // src/components/common/Image.astro (local images). Utility classes on
    // each usage still win, since these styles use low-specificity selectors.
    responsiveStyles: true,
  },

  markdown: {
    processor: unified({
      remarkPlugins: [readingTimeRemarkPlugin],
      rehypePlugins: [responsiveTablesRehypePlugin],
    }),
    shikiConfig: {
      // Code blocks follow the site theme; see the `.astro-code` rules in tailwind.css.
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '~': path.resolve(__dirname, './src'),
      },
    },
  },
});
