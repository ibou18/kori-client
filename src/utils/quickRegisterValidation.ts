/**
 * Validation / messages d'erreur pour le formulaire prospect (landing).
 */

import frAuth from "../../messages/fr/auth.json";

/** Clés des messages de validation (`auth.validation.quick.*`). */
export type QuickRegisterValidationKey = keyof typeof frAuth.validation.quick;
/** Clés des messages d'erreur (`auth.validation.quickErrors.*`). */
export type QuickRegisterErrorKey = keyof typeof frAuth.validation.quickErrors;

/**
 * Traducteurs passés par le composant (`useTranslations("auth.validation.quick")`…).
 * Sans traducteur, les messages restent en français (langue source).
 */
export type QuickRegisterValidationTranslator = (
  key: QuickRegisterValidationKey,
) => string;
export type QuickRegisterErrorTranslator = (key: QuickRegisterErrorKey) => string;

const frenchValidation: QuickRegisterValidationTranslator = (key) =>
  frAuth.validation.quick[key];
const frenchError: QuickRegisterErrorTranslator = (key) =>
  frAuth.validation.quickErrors[key];

export type QuickRegisterFormInput = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  services: string[];
};

export type QuickRegisterFieldErrors = Partial<{
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  services: string;
}>;

/**
 * Valide le formulaire prospect.
 * @returns erreurs par champ (objet vide = OK)
 */
export function validateQuickRegisterForm(
  formData: QuickRegisterFormInput,
  t: QuickRegisterValidationTranslator = frenchValidation,
): QuickRegisterFieldErrors {
  const errors: QuickRegisterFieldErrors = {};

  if (!formData.email || !formData.email.includes("@")) {
    errors.email = t("emailInvalid");
  }
  if (!formData.firstName.trim()) {
    errors.firstName = t("firstNameRequired");
  }
  if (!formData.lastName.trim()) {
    errors.lastName = t("lastNameRequired");
  }
  if (!formData.phone || formData.phone.length < 8) {
    errors.phone = t("phoneInvalid");
  }
  if (formData.services.length === 0) {
    errors.services = t("servicesRequired");
  }

  return errors;
}

/**
 * Message lisible pour les erreurs d'inscription prospect.
 */
export function getQuickRegisterErrorMessage(
  error: unknown,
  t: QuickRegisterErrorTranslator = frenchError,
): string {
  const err = error as {
    response?: { data?: { errorCode?: string; message?: string } };
    errorCode?: string;
    message?: string;
  };

  const errorCode = err?.response?.data?.errorCode || err?.errorCode;

  const errorMessages: Record<string, QuickRegisterErrorKey> = {
    EMAIL_ALREADY_EXISTS: "emailAlreadyExists",
    VALIDATION_ERROR: "validationError",
    NETWORK_ERROR: "networkError",
  };

  if (errorCode && errorMessages[errorCode]) {
    return t(errorMessages[errorCode]);
  }

  return err?.response?.data?.message || err?.message || t("generic");
}
