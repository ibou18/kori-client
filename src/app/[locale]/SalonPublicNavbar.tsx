"use client";

import LogoutButton from "@/app/components/LogoutButton";
import { LocaleSwitch } from "@/components/locale-switch";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CLIENT } from "@/shared/constantes";
import { Calendar, LayoutDashboard, LifeBuoy, LogIn, Menu } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SalonSignInDialog } from "./salon/[id]/components/web-booking/SalonSignInDialog";

type SalonPublicNavbarProps = {
  locale: string;
};

/**
 * Barre du parcours client d'un salon (page, réservation, boutique) : sans logo korí, elle se fond dans le thème du salon
 * (variables `--site-*` posées sur <html> par SalonThemeProvider).
 */
export function SalonPublicNavbar({
  locale,
}: SalonPublicNavbarProps) {
  const t = useTranslations("salon.navbar");
  const { data: session, status } = useSession();
  const user = session?.user as
    | { role?: string; firstName?: string; email?: string | null }
    | undefined;
  const isClient = user?.role === CLIENT;
  const isAuthenticated = status === "authenticated";
  // Pendant la lecture de la session, on n'affiche ni « Se connecter » ni le compte.
  const isGuest = status === "unauthenticated";
  // Connexion en fenêtre : on reste sur la page du salon une fois connecté.
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <header
      // Ombre vers le haut : recouvre la bande crème (py-2 de [locale]/layout.tsx) au-dessus de la barre.
      className="sticky top-0 z-40 w-full bg-site-bg text-site-fg shadow-[0_-0.5rem_0_var(--site-bg)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-end gap-3">
          <nav
            className="hidden md:flex flex-1 items-center justify-end gap-6"
            aria-label={t("navAria")}
          >
            <Link
              href={`/${locale}/support`}
              className="text-sm font-medium text-site-fg-2 hover:text-site-fg transition-colors inline-flex items-center gap-1.5"
            >
              <LifeBuoy className="size-4" aria-hidden />
              {t("support")}
            </Link>
            {isAuthenticated && isClient && (
              <Link
                href={`/${locale}/mes-rendez-vous`}
                className="text-sm font-semibold text-site-accent hover:text-site-fg transition-colors inline-flex items-center gap-1.5"
              >
                <Calendar className="size-4" aria-hidden />
                {t("myAppointments")}
              </Link>
            )}
            {isAuthenticated && !isClient && (
              <Link
                href={`/${locale}/admin/dashboard`}
                className="text-sm font-medium text-site-fg-2 hover:text-site-fg transition-colors inline-flex items-center gap-1.5"
              >
                <LayoutDashboard className="size-4" aria-hidden />
                {t("mySpace")}
              </Link>
            )}
            <LocaleSwitch themed />
            {isGuest && (
              <Button
                type="button"
                size="sm"
                onClick={() => setSignInOpen(true)}
                className="inline-flex items-center gap-2 bg-site-accent text-site-on-accent hover:bg-site-accent hover:opacity-90"
              >
                <LogIn className="size-4" />
                {t("signIn")}
              </Button>
            )}
            {isAuthenticated && (
              <div className="flex items-center gap-3 pl-2 border-l border-site-border">
                <span className="text-sm text-site-fg-2 max-w-[10rem] truncate">
                  {user?.firstName || user?.email}
                </span>
                <LogoutButton className="mt-0 py-1 px-2 text-sm font-medium text-site-fg-2 hover:bg-site-surface hover:text-site-fg" />
              </div>
            )}
          </nav>

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("openMenu")}
                  className="text-site-fg hover:bg-site-surface hover:text-site-fg"
                >
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="flex flex-col border-site-border bg-site-bg text-site-fg">
                <SheetHeader>
                  <SheetTitle className="truncate text-site-fg">
                    {(isAuthenticated && (user?.firstName || user?.email)) || t("menu")}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-2">
                  <SheetClose asChild>
                    <Link
                      href={`/${locale}/support`}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-site-fg hover:bg-site-surface"
                    >
                      <LifeBuoy className="size-4" />
                      {t("support")}
                    </Link>
                  </SheetClose>
                  {isAuthenticated && isClient && (
                    <SheetClose asChild>
                      <Link
                        href={`/${locale}/mes-rendez-vous`}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-site-accent hover:bg-site-surface"
                      >
                        <Calendar className="size-4" />
                        {t("myAppointments")}
                      </Link>
                    </SheetClose>
                  )}
                  {isAuthenticated && !isClient && (
                    <SheetClose asChild>
                      <Link
                        href={`/${locale}/admin/dashboard`}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-site-fg hover:bg-site-surface"
                      >
                        <LayoutDashboard className="size-4" />
                        {t("mySpace")}
                      </Link>
                    </SheetClose>
                  )}
                </div>
                <div className="mt-auto pt-6 border-t border-site-border space-y-3">
                  <LocaleSwitch themed />
                  {isGuest && (
                    <SheetClose asChild>
                      <Button
                        type="button"
                        onClick={() => setSignInOpen(true)}
                        className="w-full bg-site-accent text-site-on-accent hover:bg-site-accent hover:opacity-90"
                      >
                        {t("signIn")}
                      </Button>
                    </SheetClose>
                  )}
                  {isAuthenticated && (
                    <LogoutButton className="mt-0 py-1 px-2 text-sm font-medium text-site-fg-2 hover:bg-site-surface hover:text-site-fg" />
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      <SalonSignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
    </header>
  );
}
