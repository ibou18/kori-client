import { localeFromPathname } from "./config";

/**
 * Langue de la page, envoyée à l'API dans `X-App-Language` : le serveur traduit
 * selon elle le catalogue par défaut (types de salon, catégories, services et
 * options importés en français). Côté serveur (pas de `window`), rien n'est envoyé
 * et l'API répond en français.
 */
export const APP_LANGUAGE_HEADER = "X-App-Language";

export function currentAppLanguage(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return localeFromPathname(window.location.pathname);
}

/** Ajoute l'en-tête de langue aux en-têtes d'une requête axios. */
export function withAppLanguage(headers: { set(name: string, value: string): unknown }): void {
  const lang = currentAppLanguage();
  if (lang) headers.set(APP_LANGUAGE_HEADER, lang);
}
