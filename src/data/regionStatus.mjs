// CS-R06B.1 — SEULE source de vérité de l'ouverture à l'indexation des pages régionales.
// Lue par les pages (noindex), le pied de page (lien vers /regions/) et astro.config.mjs (sitemap).
// CS-R06B.4 : les 18 pages et le hub sont ouverts à l'indexation à la demande de Sébastien. C'est un
// réglage technique, PAS une preuve de relecture éditoriale. Retirer un slug repasse la page en
// noindex, hors sitemap et hors des listes de liens.

/** Pages /regions/[slug]/ approuvées : indexables et présentes dans le sitemap. @type {string[]} */
export const APPROVED_REGIONS = [
  "hauts-de-france",
  "ile-de-france",
  "normandie",
  "bretagne",
  "grand-est",
  "pays-de-la-loire",
  "centre-val-de-loire",
  "bourgogne-franche-comte",
  "nouvelle-aquitaine",
  "occitanie",
  "auvergne-rhone-alpes",
  "provence-alpes-cote-d-azur",
  "corse",
  "guadeloupe",
  "martinique",
  "guyane",
  "la-reunion",
  "mayotte",
];

/** Page d'entrée /regions/ approuvée : indexable, au sitemap, liée depuis le pied de page. @type {boolean} */
export const HUB_APPROVED = true;
