import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Toutes les URL portent la langue (/fr/…, /en/…) : les liens du site sont
  // construits ainsi et les URL canoniques / le sitemap en dépendent.
  localePrefix: "always",
  // Pas de cookie `NEXT_LOCALE` : next-intl l'écrivait à chaque page visitée, et
  // la langue d'une page visitée n'est pas un choix. Le choix explicite
  // (sélecteur FR | EN) a son propre cookie, lu par le middleware.
  localeCookie: false,
  // La langue du navigateur (Accept-Language) est ignorée : sans choix du
  // visiteur, une adresse sans langue s'ouvre en français.
  localeDetection: false,
});
