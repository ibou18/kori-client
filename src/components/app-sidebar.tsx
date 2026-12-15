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
  TrendingUp,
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
import { Link } from "@/i18n/navigation";
import type { Messages } from "@/i18n/messages";
import { useTranslations } from "next-intl";
import { NavSecondary } from "./nav-secondary";

type NavKey = keyof Messages["pro"]["nav"];
type NavItem = { titleKey: NavKey; url: string; icon: LucideIcon };

const adminNavMain: NavItem[] = [
  {
    titleKey: "dashboard",
    url: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    titleKey: "users",
    url: "/admin/users",
    icon: Users,
  },
  {
    titleKey: "prospects",
    url: "/admin/prospect",
    icon: UserPlus,
  },
  {
    titleKey: "salons",
    url: "/admin/salons",
    icon: Store,
  },
  {
    titleKey: "activation",
    url: "/admin/activation",
    icon: TrendingUp,
  },
  {
    titleKey: "crm",
    url: "/admin/crm",
    icon: ClipboardList,
  },
  {
    titleKey: "bookings",
    url: "/admin/bookings",
    icon: Calendar,
  },
  {
    titleKey: "payments",
    url: "/admin/payments",
    icon: DollarSign,
  },
  {
    titleKey: "services",
    url: "/admin/services",
    icon: Wrench,
  },
  {
    titleKey: "stats",
    url: "/admin/stats",
    icon: ChartBarIcon,
  },
  {
    titleKey: "config",
    url: "/admin/config",
    icon: Settings,
  },
  {
    titleKey: "maps",
    url: "/admin/maps",
    icon: MapIcon,
  },
  {
    titleKey: "shortlinks",
    url: "/admin/shortlinks",
    icon: Link2,
  },
  {
    titleKey: "campaigns",
    url: "/admin/campagnes",
    icon: Megaphone,
  },
];

const EMPTY_SECONDARY: { title: string; url: string; icon: LucideIcon }[] = [];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session }: any = useSession();
  const role = session?.user?.role as string | undefined;
  const salonId = session?.user?.salonId as string | undefined;
  const t = useTranslations("pro");

  const navItems = useMemo((): NavItem[] => {
    if (role === ADMIN) {
      return adminNavMain;
    }
    // Employé : accès limité au planning uniquement
    if (role === EMPLOYEE) {
      return [
        {
          titleKey: "calendar",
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
          titleKey: "dashboard",
          url: "/admin/dashboard",
          icon: LayoutDashboard,
        },
        {
          titleKey: "mySalon",
          url: salonPath,
          icon: Store,
        },
        {
          titleKey: "myMiniSite",
          url: "/admin/mon-site",
          icon: Palette,
        },
        {
          titleKey: "calendar",
          url: "/admin/calendrier",
          icon: Calendar,
        },
        {
          titleKey: "bookings",
          url: "/admin/bookings",
          icon: Calendar,
        },
        {
          titleKey: "myServices",
          url: "/admin/mes-services",
          icon: Scissors,
        },
        {
          titleKey: "myShop",
          url: "/admin/ma-boutique",
          icon: ShoppingBag,
        },
        {
          titleKey: "payments",
          url: "/admin/payments",
          icon: DollarSign,
        },
        {
          titleKey: "onlineCheckout",
          url: "/admin/encaissement",
          icon: CreditCard,
        },
      ];
    }
    return adminNavMain;
  }, [role, salonId]);

  const navMain = useMemo(
    () =>
      navItems.map(({ titleKey, ...item }) => ({
        ...item,
        title: t(`nav.${titleKey}`),
      })),
    [navItems, t],
  );

  const shellLabel = role === ADMIN ? t("shell.admin") : t("shell.pro");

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
