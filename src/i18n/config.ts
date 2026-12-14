/**
 * Langues du site : source unique, lue par le routage, le middleware,
 * le chargement des messages et les helpers de format.
 * Ajouter une langue = l'ajouter ici + créer messages/<langue>/*.json.
 */
export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Langue portée par un chemin (« /en/salon/… » → "en"), défaut sinon. */
export function localeFromPathname(pathname: string): Locale {
  const segment = pathname.split("/")[1];
  return isLocale(segment) ? segment : defaultLocale;
}

/** Retire le préfixe de langue d'un chemin (« /en/salon/1 » → « /salon/1 »). */
export function stripLocale(pathname: string): string {
  const segment = pathname.split("/")[1];
  return isLocale(segment) ? pathname.slice(segment.length + 1) || "/" : pathname;
}
