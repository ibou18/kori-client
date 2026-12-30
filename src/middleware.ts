import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import createIntlMiddleware from "next-intl/middleware";
import {
  isLocale,
  LOCALE_CHOICE_COOKIE,
  localeFromPathname,
  stripLocale,
} from "@/i18n/config";
import { routing } from "@/i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

// Liste des routes publiques accessibles sans authentification
const isPublicRoute = (pathname: string) => {
  const publicRoutes = [
    "/home",
    "/auth/signin",
    "/auth/signup",
    "/auth/forgot-password",
    "/about",
    "/contact",
    "/pricing",
  ];
  return publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(route + "/")
  );
};

const isProtectedRoute = (pathname: string) => {
  const protectedRoutes = ["/sms", "/users"];
  return protectedRoutes.some((route) => pathname.includes(route));
};

// Liste des routes qui requièrent explicitement le rôle ADMIN
const adminOnlyRoutes = ["/admin/settings", "/admin/companies"];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api")) {
    return NextResponse.next();
  }

  // Adresse sans langue (« / », « /salon/… ») : la langue choisie par le visiteur
  // avec le sélecteur, s'il y en a une. Sinon le français : next-intl ignore la langue
  // du navigateur (`localeDetection: false`, src/i18n/routing.ts).
  const firstSegment = pathname.split("/")[1];
  const choice = request.cookies.get(LOCALE_CHOICE_COOKIE)?.value;
  if (!isLocale(firstSegment) && isLocale(choice)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${choice}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  const response = await intlMiddleware(request);
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // On enlève le préfixe de langue
  const locale = localeFromPathname(pathname);
  const normalizedPathname = stripLocale(pathname);

  // Gestion centralisée des routes sous "/admin"
  if (normalizedPathname.startsWith("/admin")) {
    if (!token) {
      const url = new URL(`/${locale}/auth/signin`, request.url);
      // Chemin relatif : derrière un proxy (Coolify), request.url porte l'adresse
      // interne du conteneur (0.0.0.0:3000), que NextAuth refuse après la connexion.
      url.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
    // Comptes client : pas d’accès au back-office (réservations côté /mes-rendez-vous)
    if (token.role === "CLIENT") {
      return NextResponse.redirect(
        new URL(`/${locale}/mes-rendez-vous`, request.url)
      );
    }
    // Si la route est dans la liste des routes réservées aux ADMIN
    if (
      adminOnlyRoutes.some((route) => normalizedPathname.startsWith(route)) &&
      token.role !== "ADMIN"
    ) {
      return NextResponse.redirect(
        new URL(`/${locale}/admin/dashboard`, request.url)
      );
    }

    const jwtSalonId = (token as { salonId?: string }).salonId;

    // Employés : accès limité au planning (calendrier) + leur compte.
    // Toute autre page du back-office redirige vers le calendrier.
    if (token.role === "EMPLOYEE") {
      const employeeAllowedPrefixes = ["/admin/calendrier", "/admin/account"];
      const isAllowed = employeeAllowedPrefixes.some(
        (prefix) =>
          normalizedPathname === prefix ||
          normalizedPathname.startsWith(`${prefix}/`)
      );
      if (!isAllowed) {
        return NextResponse.redirect(
          new URL(`/${locale}/admin/calendrier`, request.url)
        );
      }
      return response;
    }

    if (token.role === "OWNER" || token.role === "EMPLOYEE") {
      const proBlockedPrefixes = [
        "/admin/users",
        "/admin/prospect",
        "/admin/services",
        "/admin/stats",
        "/admin/config",
        "/admin/maps",
      ];
      for (const prefix of proBlockedPrefixes) {
        if (
          normalizedPathname === prefix ||
          normalizedPathname.startsWith(`${prefix}/`)
        ) {
          return NextResponse.redirect(
            new URL(`/${locale}/admin/dashboard`, request.url)
          );
        }
      }

      if (
        normalizedPathname === "/admin/salons" ||
        normalizedPathname.startsWith("/admin/salons/new")
      ) {
        if (jwtSalonId) {
          return NextResponse.redirect(
            new URL(`/${locale}/admin/salons/${jwtSalonId}`, request.url)
          );
        }
        return NextResponse.redirect(
          new URL(`/${locale}/admin/dashboard`, request.url)
        );
      }

      const salonRoute = normalizedPathname.match(/^\/admin\/salons\/([^/]+)/);
      if (salonRoute && salonRoute[1] !== "new" && jwtSalonId) {
        if (salonRoute[1] !== jwtSalonId) {
          return NextResponse.redirect(
            new URL(`/${locale}/admin/salons/${jwtSalonId}`, request.url)
          );
        }
      }
    }
  }

  // Redirection pour les pages d'authentification quand l'utilisateur est déjà connecté
  if (token && normalizedPathname.startsWith("/auth")) {
    if (
      normalizedPathname === "/auth/forgot-password" ||
      normalizedPathname.startsWith("/auth/forgot-password")
    ) {
      return response;
    }
    if (token.role === "CLIENT") {
      return NextResponse.redirect(
        new URL(`/${locale}/mes-rendez-vous`, request.url)
      );
    }
    if (token.role === "EMPLOYEE") {
      return NextResponse.redirect(
        new URL(`/${locale}/admin/calendrier`, request.url)
      );
    }
    return NextResponse.redirect(
      new URL(`/${locale}/admin/dashboard`, request.url)
    );
  }

  // Accès aux routes publiques
  if (isPublicRoute(normalizedPathname)) {
    return response;
  }

  // Protéger les routes privées standards si l'utilisateur n'est pas connecté
  if (isProtectedRoute(normalizedPathname) && !token) {
    const url = new URL(`/${locale}/auth/signin`, request.url);
    url.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Exclut aussi les images de partage générées (opengraph-image, twitter-image)
    "/((?!api|_next|_vercel|opengraph-image|twitter-image|.*\\..*).*)",
    "/",
    "/(fr|en)/:path*",
  ],
};
