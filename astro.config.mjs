// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

import sitemap from '@astrojs/sitemap';

import { APPROVED_REGIONS, HUB_APPROVED } from './src/data/regionStatus.mjs';

// Pages /regions/ : au sitemap uniquement après approbation (voir regionStatus.mjs).
const isDraftRegionPage = (/** @type {string} */ page) => {
  const match = new URL(page).pathname.match(/^\/regions\/(?:([^/]+)\/)?$/);
  if (!match) return false;
  return match[1] ? !APPROVED_REGIONS.includes(match[1]) : !HUB_APPROVED;
};

// Production Cantrelle Studio
// Domaine principal hébergé chez LWS.
// Le site est publié à la racine du domaine : aucun `base` n'est nécessaire.
export default defineConfig({
  site: 'https://cantrelle-studio.com',

  integrations: [
    react(),

    sitemap({
      // /design-lab/ reste un outil interne.
      // /politique-confidentialite/ reste exclue du sitemap selon le choix SEO actuel.
      filter: (page) =>
        !page.includes('/design-lab') &&
        !page.includes('/politique-confidentialite') &&
        !isDraftRegionPage(page),
    }),
  ],
});