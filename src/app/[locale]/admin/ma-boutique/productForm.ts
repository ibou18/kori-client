import type { useTranslations } from "next-intl";
import type { AdminProduct, ProductPayload } from "./types";

/**
 * Traducteur du namespace `proShop` (`useTranslations("proShop")`). Facultatif dans les
 * helpers ci-dessous : sans lui, les messages restent en français.
 */
export type ShopTranslator = ReturnType<typeof useTranslations<"proShop">>;

/** Valeurs du formulaire (texte saisi) ; le prix est saisi en dollars, envoyé en centimes. */
export interface ProductFormValues {
  name: string;
  price: string;
  category: string;
  size: string;
  description: string;
  tip: string;
  trackStock: boolean;
  stock: string;
  isActive: boolean;
  recommendedServiceIds: string[];
}

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: "",
  price: "",
  category: "",
  size: "",
  description: "",
  tip: "",
  trackStock: false,
  stock: "",
  isActive: true,
  recommendedServiceIds: [],
};

/** `decimalSeparator` : « , » en français (défaut), « . » en anglais. */
export function productToForm(product: AdminProduct, decimalSeparator = ","): ProductFormValues {
  return {
    name: product.name,
    price: (product.priceCents / 100).toFixed(2).replace(".", decimalSeparator),
    category: product.category ?? "",
    size: product.size ?? "",
    description: product.description ?? "",
    tip: product.tip ?? "",
    trackStock: product.stockQuantity !== null,
    stock: product.stockQuantity !== null ? String(product.stockQuantity) : "",
    isActive: product.isActive,
    recommendedServiceIds: product.recommendedServices.map((s) => s.id),
  };
}

/** « 24,50 » / « 24.5 » / « 24 » → 2450. null si invalide. */
export function parsePriceToCents(value: string): number | null {
  const normalized = value.replace(/\s|\$/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents > 0 ? cents : null;
}

/** Valide le formulaire ; renvoie la charge utile serveur ou les erreurs par champ. */
export function formToPayload(
  form: ProductFormValues,
  t?: ShopTranslator,
): { ok: true; payload: ProductPayload } | { ok: false; errors: Partial<Record<keyof ProductFormValues, string>> } {
  const errors: Partial<Record<keyof ProductFormValues, string>> = {};
  const name = form.name.trim();
  if (!name) errors.name = t ? t("validation.nameRequired") : "Le nom est requis.";
  const priceCents = parsePriceToCents(form.price);
  if (priceCents === null) errors.price = t ? t("validation.priceInvalid") : "Prix invalide (ex. 24,00).";
  let stockQuantity: number | null = null;
  if (form.trackStock) {
    const stock = Number(form.stock);
    if (form.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) {
      errors.stock = t ? t("validation.stockInvalid") : "Indiquez un nombre entier (0 ou plus).";
    } else {
      stockQuantity = stock;
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  const text = (v: string) => v.trim() || null;
  return {
    ok: true,
    payload: {
      name,
      priceCents: priceCents!,
      category: text(form.category),
      size: text(form.size),
      description: text(form.description),
      tip: text(form.tip),
      stockQuantity,
      isActive: form.isActive,
      recommendedServiceIds: form.recommendedServiceIds,
    },
  };
}

/** Règles des photos produit (miroir du serveur, ProductService). */
export const PRODUCT_PHOTO_MAX = 6;
export const PRODUCT_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Message si le fichier sera refusé par le serveur, sinon null. */
export function checkProductPhoto(
  file: { type: string; size: number; name: string },
  t?: ShopTranslator,
): string | null {
  if (!PRODUCT_PHOTO_TYPES.includes(file.type))
    return t
      ? t("validation.photoType", { name: file.name })
      : `« ${file.name} » : format non accepté (PNG, JPG ou WebP).`;
  if (file.size > PRODUCT_PHOTO_MAX_BYTES)
    return t ? t("validation.photoSize", { name: file.name }) : `« ${file.name} » : 5 Mo maximum.`;
  return null;
}

/**
 * Message après un enregistrement dont certaines photos ont été refusées.
 * Le produit, lui, est enregistré : on le dit d'abord.
 */
export function photoErrorsMessage(
  errors: { fileName: string; message: string }[],
  t?: ShopTranslator,
): string | null {
  if (!errors.length) return null;
  // Le motif de refus vient du serveur (en français) : il n'est pas traduit.
  const detail = errors.map((e) => `${e.fileName} (${e.message.toLowerCase()})`).join(", ");
  if (t)
    return errors.length === 1
      ? t("validation.photoErrorsOne", { detail })
      : t("validation.photoErrorsMany", { count: errors.length, detail });
  return errors.length === 1
    ? `Produit enregistré, mais une photo n'a pas pu être ajoutée : ${detail}.`
    : `Produit enregistré, mais ${errors.length} photos n'ont pas pu être ajoutées : ${detail}.`;
}
