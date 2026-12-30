"use client";

import { useLocaleContext } from "@/lib/LocaleProvider";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { isLocale, locales, rememberLocaleChoice, stripLocale } from "@/i18n/config";

/**
 * Sélecteur de langue compact (FR | EN), partagé par le header public, le
 * back-office et les pages salon (`themed` : couleurs du thème du salon).
 */
export function LocaleSwitch({ className, themed = false }: { className?: string; themed?: boolean }) {
  const { locale, setLocale } = useLocaleContext();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const t = useTranslations("common.language");

  const switchTo = (next: string) => {
    if (next === locale) return;
    const rest = stripLocale(pathname);
    if (isLocale(next)) rememberLocaleChoice(next);
    setLocale(next);
    router.replace(`/${next}${rest === "/" ? "" : rest}`);
    router.refresh();
  };

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn(
        "flex w-fit items-center rounded-full border p-0.5 text-xs font-semibold",
        themed ? "border-site-border bg-site-surface" : "border-slate-200 bg-slate-50",
        className,
      )}
    >
      {locales.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => switchTo(code)}
          aria-pressed={locale === code}
          title={t(code)}
          className={cn(
            "rounded-full px-2.5 py-1 uppercase transition-colors",
            locale === code
              ? themed
                ? "bg-site-accent text-site-on-accent"
                : "bg-white text-[#3a5a47] shadow-sm"
              : themed
                ? "text-site-muted hover:text-site-fg"
                : "text-slate-400 hover:text-slate-600",
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
