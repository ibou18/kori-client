"use client";

import { useLocaleContext } from "@/lib/LocaleProvider";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { isLocale, locales, rememberLocaleChoice, stripLocale } from "@/i18n/config";

/** Sélecteur de langue compact (FR | EN), partagé par le header public et le back-office. */
export function LocaleSwitch({ className }: { className?: string }) {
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
        "flex w-fit items-center rounded-full border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold",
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
              ? "bg-white text-[#3a5a47] shadow-sm"
              : "text-slate-400 hover:text-slate-600",
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
