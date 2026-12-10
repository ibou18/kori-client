import { enCA, fr } from "date-fns/locale";
import type { Locale as DateFnsLocale } from "date-fns";
import "dayjs/locale/fr";
import "dayjs/locale/en-ca";
import { isLocale, type Locale } from "./config";

/**
 * Helpers de format qui suivent la langue de la page, à la place des
 * "fr-CA" / `locale: fr` codés en dur. Prendre la langue via useLocale()
 * (client) ou getLocale() (serveur).
 */
const INTL: Record<Locale, string> = { fr: "fr-CA", en: "en-CA" };
const DATE_FNS: Record<Locale, DateFnsLocale> = { fr, en: enCA };
const DAYJS: Record<Locale, string> = { fr: "fr", en: "en-ca" };

const resolve = (locale: string): Locale => (isLocale(locale) ? locale : "fr");

/** Locale BCP 47 pour Intl / toLocale*String (« fr-CA », « en-CA »). */
export const intlLocale = (locale: string) => INTL[resolve(locale)];

/** Locale date-fns, à passer en option `{ locale: dateFnsLocale(locale) }`. */
export const dateFnsLocale = (locale: string) => DATE_FNS[resolve(locale)];

/** Nom de locale dayjs, à passer à `dayjs(d).locale(dayjsLocale(locale))`. */
export const dayjsLocale = (locale: string) => DAYJS[resolve(locale)];
