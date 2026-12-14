import { isLocale } from "@/i18n/config";
import { intlLocale } from "@/i18n/format";

/**
 * Montant en dollars selon la langue : « 24,00 $ » (fr), « $24.00 » (en).
 * `locale` facultatif : le français reste le comportement par défaut.
 */
export function formatDollars(value: number, locale = "fr"): string {
  if (!isLocale(locale) || locale === "fr") {
    const amount = new Intl.NumberFormat(intlLocale("fr"), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return `${amount} $`;
  }
  return new Intl.NumberFormat(intlLocale(locale), { style: "currency", currency: "CAD" }).format(value);
}

/** 2400 → « 24,00 $ » (fr) / « $24.00 » (en). */
export function formatCents(cents: number, locale = "fr"): string {
  return formatDollars(cents / 100, locale);
}

/** Note sur une décimale (« 4,8 » / « 4.8 »). */
export function formatRating(value: number, locale: string): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** « Soin du cuir chevelu · 30 ml ». */
export function productMeta(product: { category?: string | null; size?: string | null }): string {
  return [product.category, product.size].filter(Boolean).join(" · ");
}

const STARTS_WITH_VOWEL = /^[aeiouyhàâäéèêëîïôöûü]/i;

/**
 * Vrai si le prénom appelle l'élision en français (« d'Aïcha », « qu'Aïcha ») :
 * choisit la variante `…Vowel` du message.
 */
export function startsWithVowel(name: string): boolean {
  return STARTS_WITH_VOWEL.test(name);
}

/** Codes d'erreur serveur (errorCode) ayant un message client dédié. */
export const PRODUCT_ERROR_CODES = [
  "PRODUCT_NOT_AVAILABLE",
  "PRODUCT_OUT_OF_STOCK",
  "PRODUCT_QUANTITY_TOO_HIGH",
  "PRODUCT_SALES_UNAVAILABLE",
  "PRODUCT_ORDER_EMPTY",
  "SALON_CONNECT_UNAVAILABLE",
  "PRODUCT_ORDER_NOT_PAYABLE",
] as const;
export type ProductErrorCode = (typeof PRODUCT_ERROR_CODES)[number];

/**
 * Messages traduits à passer en `extraMessages` de `readApiError`, ex. :
 * `productErrorMessages((code) => t(`errors.${code}`))` avec `useTranslations("shop")`.
 */
export function productErrorMessages(translate: (code: ProductErrorCode) => string): Record<string, string> {
  return Object.fromEntries(PRODUCT_ERROR_CODES.map((code) => [code, translate(code)]));
}

/** Motifs serveur (errorCode) → message client (français, repli par défaut). */
const PRODUCT_ERROR_MESSAGES: Record<ProductErrorCode, string> = {
  PRODUCT_NOT_AVAILABLE: "Un des produits n'est plus disponible. Retirez-le de votre panier.",
  PRODUCT_OUT_OF_STOCK: "Un des produits n'est plus en stock en quantité suffisante.",
  PRODUCT_QUANTITY_TOO_HIGH: "Quantité trop élevée pour un des produits (20 maximum).",
  PRODUCT_SALES_UNAVAILABLE: "Ce salon ne vend pas de produits en ligne pour le moment.",
  PRODUCT_ORDER_EMPTY: "Votre panier est vide.",
  SALON_CONNECT_UNAVAILABLE: "Ce salon ne peut pas encaisser de paiement pour le moment. Réessayez plus tard.",
  PRODUCT_ORDER_NOT_PAYABLE: "Cette commande n'est plus en attente de paiement.",
};

/**
 * Message lisible d'une erreur d'API. `handleError` (requestsConfig) relance l'erreur
 * axios enrichie de `errorDetails.responseData` = corps de la réponse serveur.
 */
export function readApiError(
  e: unknown,
  extraMessages: Record<string, string> = {},
  fallback = "Une erreur est survenue. Réessayez.",
): { message: string; errorCode?: string; details?: Record<string, unknown> } {
  const data = (e as { errorDetails?: { responseData?: Record<string, unknown> } })?.errorDetails?.responseData;
  const nested = data?.error as Record<string, unknown> | undefined;
  const errorCode = (data?.errorCode ?? nested?.errorCode) as string | undefined;
  const serverMessage = (data?.message ?? nested?.message) as string | undefined;
  const details = (data?.details ?? nested?.details) as Record<string, unknown> | undefined;
  const messages: Record<string, string> = { ...PRODUCT_ERROR_MESSAGES, ...extraMessages };
  return {
    errorCode,
    details,
    message:
      (errorCode && messages[errorCode]) ||
      serverMessage ||
      (e as { formattedMessage?: string })?.formattedMessage ||
      fallback,
  };
}
