/**
 * Questions fréquentes de la landing : clés des entrées `home.faq.items.<clé>`
 * (question / answer) dans messages/<langue>/home.json.
 * Module sans « use client » : réutilisé côté serveur pour le JSON-LD FAQPage,
 * qui doit refléter exactement le contenu visible (même langue, mêmes textes).
 */
export const LANDING_FAQ_KEYS = [
  "free",
  "howToBook",
  "payments",
  "cancel",
  "independent",
  "region",
] as const;

export type LandingFaqKey = (typeof LANDING_FAQ_KEYS)[number];
