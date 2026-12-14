import type { Messages } from "./messages";

// Clés typées : useTranslations("salon")("cle.inconnue") devient une erreur TypeScript.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface IntlMessages extends Messages {}
}
