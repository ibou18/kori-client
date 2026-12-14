"use client";

import LogoutButton from "@/app/components/LogoutButton";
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
import logo from "@/assets/logo-black.png";
import { Calendar, LayoutDashboard, LifeBuoy, LogIn, Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SalonSignInDialog } from "./salon/[id]/components/web-booking/SalonSignInDialog";

type SalonPublicNavbarProps = {
  locale: string;
};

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
  // Connexion en fenêtre : on reste sur la page du salon une fois connecté.
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur border-b border-[#53745D]/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-3">
          <Link
            href={`/${locale}`}
            className="flex shrink-0 items-center"
            aria-label={t("homeAria")}
          >
            <Image
              src={logo}
              alt="Korí"
              className="h-9 w-auto"
              width={1000}
              height={1000}
            />
          </Link>

          <nav
            className="hidden md:flex flex-1 items-center justify-end gap-6"
            aria-label={t("navAria")}
          >
            <Link
              href={`/${locale}/support`}
              className="text-sm font-medium text-slate-600 hover:text-[#53745D] transition-colors inline-flex items-center gap-1.5"
            >
              <LifeBuoy className="size-4" aria-hidden />
              {t("support")}
            </Link>
            {isAuthenticated && isClient && (
              <Link
                href={`/${locale}/mes-rendez-vous`}
                className="text-sm font-semibold text-[#53745D] hover:text-[#3a5a47] transition-colors inline-flex items-center gap-1.5"
              >
                <Calendar className="size-4" aria-hidden />
                {t("myAppointments")}
              </Link>
            )}
            {isAuthenticated && !isClient && (
              <Link
                href={`/${locale}/admin/dashboard`}
                className="text-sm font-medium text-slate-600 hover:text-[#53745D] transition-colors inline-flex items-center gap-1.5"
              >
                <LayoutDashboard className="size-4" aria-hidden />
                {t("mySpace")}
              </Link>
            )}
            {!isAuthenticated && (
              <Button
                type="button"
                size="sm"
                onClick={() => setSignInOpen(true)}
                className="inline-flex items-center gap-2 bg-[#53745D] hover:bg-[#4A6854] text-white"
              >
                <LogIn className="size-4" />
                {t("signIn")}
              </Button>
            )}
            {isAuthenticated && (
              <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
                <span className="text-sm text-slate-600 max-w-[10rem] truncate">
                  {user?.firstName || user?.email}
                </span>
                <LogoutButton className="mt-0 py-1 px-2 text-sm font-medium text-muted-foreground hover:text-foreground" />
              </div>
            )}
          </nav>

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("openMenu")}>
                  <Menu className="size-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="flex flex-col">
                <SheetHeader>
                  <SheetTitle>{t("menu")}</SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-2">
                  <SheetClose asChild>
                    <Link
                      href={`/${locale}/support`}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-[#F0F4F1]"
                    >
                      <LifeBuoy className="size-4" />
                      {t("support")}
                    </Link>
                  </SheetClose>
                  {isAuthenticated && isClient && (
                    <SheetClose asChild>
                      <Link
                        href={`/${locale}/mes-rendez-vous`}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-[#53745D] hover:bg-[#F0F4F1]"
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
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-[#F0F4F1]"
                      >
                        <LayoutDashboard className="size-4" />
                        {t("mySpace")}
                      </Link>
                    </SheetClose>
                  )}
                </div>
                <div className="mt-auto pt-6 border-t space-y-3">
                  {!isAuthenticated ? (
                    <SheetClose asChild>
                      <Button
                        type="button"
                        onClick={() => setSignInOpen(true)}
                        className="w-full bg-[#53745D] hover:bg-[#4A6854]"
                      >
                        {t("signIn")}
                      </Button>
                    </SheetClose>
                  ) : (
                    <LogoutButton className="mt-0 py-1 px-2 text-sm font-medium text-muted-foreground hover:text-foreground" />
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
