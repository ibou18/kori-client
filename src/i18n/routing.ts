import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Toutes les URL portent la langue (/fr/…, /en/…) : les liens du site sont
  // construits ainsi et les URL canoniques / le sitemap en dépendent.
  localePrefix: "always",
  // Pas de cookie `NEXT_LOCALE` : next-intl l'écrivait à chaque page visitée et
  // le lisait avant la langue du navigateur. Un visiteur arrivé une fois par un
  // lien en /fr restait en français même avec un navigateur en anglais. Le choix
  // explicite (sélecteur FR | EN) a son propre cookie, lu par le middleware.
  localeCookie: false,
});
