/** Numéro provisoire posé par le serveur à l'inscription Google / Apple (`OAuthService.isTemporaryPhone`). */
export function isTemporaryPhone(phone: string | null | undefined): boolean {
  return !!phone && phone.startsWith("999") && phone.length >= 13;
}

/**
 * Champs du profil à demander avant de réserver : prénom et nom d'au moins 2 caractères
 * (règle de POST /auth/complete-oauth-registration) et un vrai numéro de téléphone.
 */
export function missingBookingProfileFields(user: {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
} | null | undefined): string[] {
  const missing: string[] = [];
  if ((user?.firstName ?? "").trim().length < 2) missing.push("firstName");
  if ((user?.lastName ?? "").trim().length < 2) missing.push("lastName");
  if (!user?.phone?.trim() || isTemporaryPhone(user.phone)) missing.push("phone");
  return missing;
}
