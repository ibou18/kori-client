"use client";

import { cn } from "@/lib/utils";
import { OWNER } from "@/shared/constantes";
import { AlertTriangle, ArrowRight, Clock, CreditCard } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ENCAISSEMENT_PATH, type StripeConnectStatus, useMyStripeAccount } from "./useStripeConnect";

/** Textes : `proBookings.encaissement.banner.<key>.{title,text,cta}`. */
const COPY: Partial<
  Record<
    StripeConnectStatus,
    { key: "notStarted" | "incomplete" | "actionRequired" | "inReview"; tone: "brand" | "amber" | "blue" }
  >
> = {
  NOT_STARTED: { tone: "brand", key: "notStarted" },
  INCOMPLETE: { tone: "amber", key: "incomplete" },
  ACTION_REQUIRED: { tone: "amber", key: "actionRequired" },
  IN_REVIEW: { tone: "blue", key: "inReview" },
};

const TONES = {
  brand: "border-[#34503F]/20 bg-[#F0F4F1] text-[#34503F]",
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  blue: "border-sky-200 bg-sky-50 text-sky-900",
};

/**
 * Rappel compact vers la page Encaissement, affiché tant que le compte de paiement
 * n'est pas actif (tableau de bord, Ma boutique). Rien n'est affiché une fois actif
 * ou si l'état n'a pas pu être lu.
 */
export function StripeSetupBanner({ className }: { className?: string }) {
  const t = useTranslations("proBookings.encaissement.banner");
  const params = useParams();
  const locale = (params.locale as string) || "fr";
  const { data: session } = useSession();
  const isOwner = (session?.user as { role?: string } | undefined)?.role === OWNER;
  const { data } = useMyStripeAccount({ enabled: isOwner });
  const copy = data ? COPY[data.status] : undefined;
  if (!isOwner || !copy) return null;

  const Icon = copy.tone === "brand" ? CreditCard : copy.tone === "amber" ? AlertTriangle : Clock;

  return (
    <Link
      href={`/${locale}${ENCAISSEMENT_PATH}`}
      className={cn(
        "group flex items-center gap-4 rounded-2xl border p-4 transition hover:shadow-sm",
        TONES[copy.tone],
        className,
      )}
    >
      <Icon className="size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{t(`${copy.key}.title`)}</p>
        <p className="text-sm opacity-80">{t(`${copy.key}.text`)}</p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold">
        {t(`${copy.key}.cta`)}
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
