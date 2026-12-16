"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import logo from "@/assets/logo-white.png";
import { StoreBadges } from "./StoreBadges";

const columns = [
  {
    title: null,
    links: [
      { label: "columns.kori.about", href: "/about" },
      { label: "columns.kori.support", href: "/support" },
    ],
  },
  {
    title: "columns.pros.title",
    links: [
      { label: "columns.pros.createSalon", href: "/inscription" },
      { label: "columns.pros.signIn", href: "/auth/signin" },
      { label: "columns.pros.terms", href: "/terms/cgu-pro" },
    ],
  },
  {
    title: "columns.legal.title",
    links: [
      { label: "columns.legal.clientTerms", href: "/terms/cgu-client" },
      { label: "columns.legal.privacy", href: "/terms/privacy-policy" },
      { label: "columns.legal.salesTerms", href: "/terms/cgv" },
    ],
  },
] as const;

/** Pied de page de la landing. */
export function LandingFooter({
  cities = [],
}: {
  cities?: { slug: string; name: string }[];
}) {
  const t = useTranslations("home.footer");
  const directory = useTranslations("directory");
  const locale = useLocale();
  return (
    <footer className="bg-[#1c1f1d] py-16 text-white">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div>
            <Image src={logo} alt="korí" className="h-9 w-auto" width={400} height={160} />
            <p className="mt-4 max-w-xs text-sm text-white/60">
              {t("tagline")}
            </p>
            <StoreBadges className="mt-6" size="sm" />
          </div>
          {columns.map((col) => (
            <div key={col.title ?? "kori"}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
                {/* « korí » : nom de marque, non traduit */}
                {col.title ? t(col.title) : "korí"}
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={`/${locale}${link.href}`}
                      className="text-white/80 transition-colors hover:text-white"
                    >
                      {t(link.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {cities.length > 0 && (
          <nav aria-label={directory("ui.citiesHeading")} className="mt-12">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/50">
              {directory("ui.citiesHeading")}
            </h3>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {cities.map((city) => (
                <li key={city.slug}>
                  <Link href={`/${locale}/${city.slug}`} className="text-white/80 transition-colors hover:text-white">
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row">
          <p>{t("rights", { year: String(new Date().getFullYear()) })}</p>
          <p>{t("madeIn")}</p>
        </div>
      </div>
    </footer>
  );
}
