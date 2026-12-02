"use client";

import {
  Calendar,
  ChartBarIcon,
  DollarSign,
  LayoutDashboard,
  Link2,
  Megaphone,
  ClipboardList,
  MapIcon,
  Scissors,
  ShoppingBag,
  Settings,
  Store,
  UserPlus,
  Users,
  Wrench,
  Palette,
  CreditCard,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import * as React from "react";
import { useMemo } from "react";

import { NavMainSimple } from "@/components/nav-main-simple";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { ADMIN, EMPLOYEE, LOGO_BLACK, OWNER } from "@/shared/constantes";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { NavSecondary } from "./nav-secondary";

const adminNavMain = [
  {
    title: "Dashboard",
    url: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Utilisateurs",
    url: "/admin/users",
    icon: Users,
  },
  {
    title: "Prospects",
    url: "/admin/prospect",
    icon: UserPlus,
  },
  {
    title: "Salons",
    url: "/admin/salons",
    icon: Store,
  },
  {
    title: "Relances CRM",
    url: "/admin/crm",
    icon: ClipboardList,
  },
  {
    title: "Réservations",
    url: "/admin/bookings",
    icon: Calendar,
  },
  {
    title: "Paiements",
    url: "/admin/payments",
    icon: DollarSign,
  },
  {
    title: "Services",
    url: "/admin/services",
    icon: Wrench,
  },
  {
    title: "Statistiques",
    url: "/admin/stats",
    icon: ChartBarIcon,
  },
  {
    title: "Configuration",
    url: "/admin/config",
    icon: Settings,
  },
  {
    title: "Cartes",
    url: "/admin/maps",
    icon: MapIcon,
  },
  {
    title: "Liens courts",
    url: "/admin/shortlinks",
    icon: Link2,
  },
  {
    title: "Campagnes",
    url: "/admin/campagnes",
    icon: Megaphone,
  },
];

const EMPTY_SECONDARY: { title: string; url: string; icon: LucideIcon }[] = [];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session }: any = useSession();
  const role = session?.user?.role as string | undefined;
  const salonId = session?.user?.salonId as string | undefined;

  const navMain = useMemo(() => {
    if (role === ADMIN) {
      return adminNavMain;
    }
    // Employé : accès limité au planning uniquement
    if (role === EMPLOYEE) {
      return [
        {
          title: "Calendrier",
          url: "/admin/calendrier",
          icon: Calendar,
        },
      ];
    }
    if (role === OWNER) {
      const salonPath = salonId
        ? `/admin/salons/${salonId}`
        : "/admin/salons";
      return [
        {
          title: "Dashboard",
          url: "/admin/dashboard",
          icon: LayoutDashboard,
        },
        {
          title: "Mon salon",
          url: salonPath,
          icon: Store,
        },
        {
          title: "Mon mini-site",
          url: "/admin/mon-site",
          icon: Palette,
        },
        {
          title: "Calendrier",
          url: "/admin/calendrier",
          icon: Calendar,
        },
        {
          title: "Réservations",
          url: "/admin/bookings",
          icon: Calendar,
        },
        {
          title: "Mes services",
          url: "/admin/mes-services",
          icon: Scissors,
        },
        {
          title: "Ma boutique",
          url: "/admin/ma-boutique",
          icon: ShoppingBag,
        },
        {
          title: "Paiements",
          url: "/admin/payments",
          icon: DollarSign,
        },
        {
          title: "Encaissement en ligne",
          url: "/admin/encaissement",
          icon: CreditCard,
        },
      ];
    }
    return adminNavMain;
  }, [role, salonId]);

  const shellLabel =
    role === ADMIN ? "Administration" : "Espace professionnel";

  // Page d'accueil du shell selon le rôle (employé → planning uniquement)
  const homeUrl = role === EMPLOYEE ? "/admin/calendrier" : "/admin/dashboard";

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={homeUrl}>
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-[#F0F4F1]">
                  <Image src={LOGO_BLACK} alt="Kori" width={32} height={32} />
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-semibold">Korí</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {shellLabel}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMainSimple items={navMain} />
        <NavSecondary items={EMPTY_SECONDARY} className="mt-auto" />
      </SidebarContent>
    </Sidebar>
  );
}
