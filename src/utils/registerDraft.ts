/**
 * Brouillon du formulaire d'inscription `/inscription`.
 *
 * Une personne qui arrive d'une publicité remplit souvent le formulaire en
 * plusieurs fois (appel, notification, retour plus tard). Les champs saisis
 * sont gardés 7 jours dans le navigateur et rechargés au retour ; rien n'est
 * perdu à un rafraîchissement.
 *
 * Jamais stockés : le mot de passe (sécurité) et les photos (objets `File`,
 * non sérialisables). Le brouillon est effacé dès que le salon est créé.
 */

export const REGISTER_DRAFT_STORAGE_KEY = "kori_register_draft";
export const REGISTER_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Version du format : à incrémenter si la forme des champs change. */
export const REGISTER_DRAFT_VERSION = 1;

export interface RegisterDraftAddress {
  street: string;
  city: string;
  postalCode: string;
  country: string;
  apartment?: string;
  latitude?: number;
  longitude?: number;
  formattedAddress?: string;
}

/** Champs conservés entre deux visites. */
export interface RegisterDraftFields {
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  countryCode: string;
  selectedCountryCode?: string;
  acceptTerms: boolean;
  services: string[];
  extraOffer: "yes" | "no";
  collectDeposit: "yes" | "no";
  salonName: string;
  salonDescription: string;
  salonAddress: RegisterDraftAddress | null;
}

export interface RegisterDraft {
  version: number;
  savedAt: string;
  /** Étape atteinte (index), pour ne pas repartir de zéro. */
  step: number;
  fields: RegisterDraftFields;
}

const DRAFT_KEYS: (keyof RegisterDraftFields)[] = [
  "email",
  "lastName",
  "firstName",
  "phone",
  "countryCode",
  "selectedCountryCode",
  "acceptTerms",
  "services",
  "extraOffer",
  "collectDeposit",
  "salonName",
  "salonDescription",
  "salonAddress",
];

/** Ne garde que les champs du brouillon (ni mot de passe, ni photos, ni horaires). */
export function pickDraftFields<T extends RegisterDraftFields>(
  formData: T,
): RegisterDraftFields {
  const fields = {} as Record<string, unknown>;
  for (const key of DRAFT_KEYS) fields[key] = formData[key];
  return fields as unknown as RegisterDraftFields;
}

/** Un brouillon vide (rien de saisi) ne mérite pas d'être stocké. */
export function isDraftEmpty(fields: RegisterDraftFields): boolean {
  return (
    !fields.email.trim() &&
    !fields.firstName.trim() &&
    !fields.lastName.trim() &&
    !fields.phone.trim() &&
    !fields.salonName.trim() &&
    fields.services.length === 0 &&
    !fields.salonAddress
  );
}

export function serializeDraft(
  fields: RegisterDraftFields,
  step: number,
  now: Date = new Date(),
): string {
  const draft: RegisterDraft = {
    version: REGISTER_DRAFT_VERSION,
    savedAt: now.toISOString(),
    step,
    fields,
  };
  return JSON.stringify(draft);
}

/**
 * Relit un brouillon. `null` si absent, illisible, d'une autre version ou
 * expiré : on repart alors d'un formulaire vide, jamais d'une erreur.
 */
export function parseDraft(
  raw: string | null,
  now: Date = new Date(),
): RegisterDraft | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<RegisterDraft>;
    if (!value || typeof value !== "object") return null;
    if (value.version !== REGISTER_DRAFT_VERSION) return null;
    if (typeof value.savedAt !== "string") return null;
    const savedAt = new Date(value.savedAt).getTime();
    if (Number.isNaN(savedAt) || now.getTime() - savedAt > REGISTER_DRAFT_TTL_MS) {
      return null;
    }
    const fields = value.fields;
    if (!fields || typeof fields !== "object") return null;
    if (typeof fields.email !== "string" || !Array.isArray(fields.services)) {
      return null;
    }
    return {
      version: REGISTER_DRAFT_VERSION,
      savedAt: value.savedAt,
      step: typeof value.step === "number" && value.step >= 0 ? value.step : 0,
      fields: fields as RegisterDraftFields,
    };
  } catch {
    return null;
  }
}

/** Le stockage peut être indisponible (navigation privée) : jamais d'exception. */
export function saveDraft(fields: RegisterDraftFields, step: number): void {
  if (typeof window === "undefined") return;
  try {
    if (isDraftEmpty(fields)) {
      window.localStorage.removeItem(REGISTER_DRAFT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      REGISTER_DRAFT_STORAGE_KEY,
      serializeDraft(fields, step),
    );
  } catch {
    /* stockage indisponible : le brouillon n'est pas conservé */
  }
}

export function loadDraft(): RegisterDraft | null {
  if (typeof window === "undefined") return null;
  try {
    return parseDraft(window.localStorage.getItem(REGISTER_DRAFT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(REGISTER_DRAFT_STORAGE_KEY);
  } catch {
    /* rien à effacer */
  }
}
