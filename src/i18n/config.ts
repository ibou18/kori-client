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

/**
 * Choix de langue fait par le visiteur avec le sélecteur FR | EN. Seul ce
 * choix est mémorisé : la langue d'une page visitée ne l'est pas (le cookie
 * `NEXT_LOCALE` de next-intl est désactivé, voir `routing.ts`). Sans choix, une
 * adresse sans langue s'ouvre en français, quelle que soit celle du navigateur.
 */
export const LOCALE_CHOICE_COOKIE = "KORI_LOCALE";

/** Mémorise le choix de langue du visiteur (un an). Côté navigateur uniquement. */
export function rememberLocaleChoice(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_CHOICE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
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
