/**
 * Validation / messages d'erreur pour le formulaire de login.
 */

import frAuth from "../../messages/fr/auth.json";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Clés des messages (`auth.login.errors.*`). */
export type LoginErrorKey = keyof typeof frAuth.login.errors;

/**
 * Traducteur passé par le composant (`useTranslations("auth.login.errors")`).
 * Sans traducteur, les messages restent en français (langue source).
 */
export type LoginErrorTranslator = (key: LoginErrorKey) => string;

const french: LoginErrorTranslator = (key) => frAuth.login.errors[key];

export type LoginCredentials = {
  email: string;
  password: string;
};

/**
 * Valide email + mot de passe avant l'appel signIn.
 * @returns message d'erreur ou null si OK
 */
export function validateLoginCredentials(
  credentials: LoginCredentials,
  t: LoginErrorTranslator = french,
): string | null {
  const email = credentials.email.trim();
  const password = credentials.password;

  if (!email) {
    return t("emailRequired");
  }
  if (!EMAIL_RE.test(email)) {
    return t("emailInvalid");
  }
  if (!password.trim()) {
    return t("passwordRequired");
  }
  return null;
}

/**
 * Message lisible à partir d'une erreur NextAuth / réseau. Un message inconnu
 * (texte renvoyé par l'API) est rendu tel quel.
 */
export function getLoginErrorMessage(
  error: unknown,
  t: LoginErrorTranslator = french,
): string {
  if (typeof error === "string" && error.trim()) {
    if (error === "CredentialsSignin") {
      return t("invalidCredentials");
    }
    return error;
  }

  const err = error as {
    error?: string;
    message?: string;
  };

  const code = err?.error || err?.message;
  if (code === "CredentialsSignin") {
    return t("invalidCredentials");
  }
  if (typeof code === "string" && code.trim()) {
    return code;
  }

  return t("generic");
}
