import {
  ADMIN,
  CLIENT,
  EMPLOYEE,
  OWNER,
  TRAVELER,
  USER,
} from "@/shared/constantes";

/**
 * Chemin absolu après authentification réussie (avec préfixe locale).
 */
export function getPostAuthRedirectPath(
  locale: string,
  role: string | undefined
): string {
  const prefix = `/${locale || "fr"}`;
  switch (role) {
    case CLIENT:
      return `${prefix}/mes-rendez-vous`;
    case EMPLOYEE:
      // Les employés n'ont accès qu'au planning
      return `${prefix}/admin/calendrier`;
    case ADMIN:
    case OWNER:
      return `${prefix}/admin/dashboard`;
    case USER:
      return `${prefix}/admin/trips`;
    case TRAVELER:
      return `${prefix}/admin/deliveries`;
    default:
      return `${prefix}/admin/dashboard`;
  }
}

export function usesAdminShellRole(role: string | undefined): boolean {
  if (!role) return false;
  return role === ADMIN || role === OWNER || role === EMPLOYEE;
}

/**
 * `callbackUrl` de la page de connexion (posé par la page salon ou par le middleware,
 * relatif ou absolu) ramené à un chemin interne au site. Tout ce qui sort du site
 * (autre domaine, `//evil.com`, `javascript:`…) donne `null` : pas de redirection ouverte.
 */
export function safeCallbackPath(raw: string | null | undefined, origin: string): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw, origin);
    if (url.origin !== new URL(origin).origin) return null;
    const path = `${url.pathname}${url.search}${url.hash}`;
    // Revenir sur la page de connexion bouclerait.
    if (/^\/(fr|en)\/auth\//.test(url.pathname) || url.pathname.startsWith("/auth/")) return null;
    return path.startsWith("/") && !path.startsWith("//") ? path : null;
  } catch {
    return null;
  }
}
