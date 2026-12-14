import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

export const routing = defineRouting({
  locales,
  defaultLocale,
  // Toutes les URL portent la langue (/fr/…, /en/…) : les liens du site sont
  // construits ainsi et les URL canoniques / le sitemap en dépendent.
  localePrefix: "always",
});
