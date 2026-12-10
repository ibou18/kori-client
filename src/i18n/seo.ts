import { defaultLocale, isLocale, locales, type Locale } from "./config";

/**
 * URL de référencement d'une page traduite : canonique dans la langue de la
 * page + liens hreflang vers chaque langue (x-default = français).
 * `path` est le chemin sans préfixe de langue (« », « /inscription »…).
 * Une page qui n'existe qu'en français (textes légaux) n'utilise pas ces
 * helpers : sa canonique reste /fr/….
 */
const HREFLANG: Record<Locale, string> = { fr: "fr-CA", en: "en-CA" };
const OG_LOCALE: Record<Locale, string> = { fr: "fr_CA", en: "en_CA" };

const resolve = (locale: string): Locale => (isLocale(locale) ? locale : defaultLocale);

export const localizedPath = (locale: string, path = "") => `/${resolve(locale)}${path}`;

/** Code hreflang / `inLanguage` (« fr-CA », « en-CA »). */
export const hreflang = (locale: string) => HREFLANG[resolve(locale)];

/** Locale Open Graph (« fr_CA », « en_CA »). */
export const ogLocale = (locale: string) => OG_LOCALE[resolve(locale)];

/** Liens vers chaque langue, chemins relatifs (résolus via metadataBase). */
export function languageAlternates(path = ""): Record<string, string> {
  return {
    ...Object.fromEntries(locales.map((l) => [HREFLANG[l], `/${l}${path}`])),
    "x-default": `/${defaultLocale}${path}`,
  };
}

/** `alternates` d'une page traduite, pour `generateMetadata`. */
export function localizedAlternates(locale: string, path = "") {
  return { canonical: localizedPath(locale, path), languages: languageAlternates(path) };
}
