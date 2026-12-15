"use client";

import { useGetAdminSalonOnboarding } from "@/app/data/hooks";
import type {
  OnboardingStepState,
  OnboardingTimelineEvent,
  SalonOnboardingRow,
} from "@/app/data/services";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { dayjsLocale } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import dayjs from "dayjs";
import { AlertTriangle, Check, ChevronDown, TrendingUp } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { StageBadge, useBlockedReasonLabel, useStepLabel } from "./onboardingLabels";

/**
 * Évolution de l'activation d'un salon, pour l'admin, en version compacte :
 * une ligne de synthèse, les alertes, les 9 étapes en pastilles (date au survol)
 * et l'historique replié. kori-server docs/PROSPECTS_META.md.
 */

const KNOWN_SOURCES = ["meta_lead_form", "inscription_web", "landing_page"] as const;
const STRIPE_REASONS = [
  "past_due",
  "currently_due",
  "pending_verification",
  "under_review",
  "rejected",
] as const;

/** Raison Stripe lisible : « requirements.past_due » → « informations en retard ». */
function useStripeReason() {
  const t = useTranslations("admin.evolution.stripeReasons");
  return (raw: string) => {
    const known = STRIPE_REASONS.find((r) => raw.includes(r));
    return known ? t(known) : t("other", { reason: raw });
  };
}

function StepChip({
  step,
  row,
  isNext,
  formatDate,
  formatShort,
}: {
  step: OnboardingStepState;
  row: SalonOnboardingRow;
  isNext: boolean;
  formatDate: (d: string) => string;
  formatShort: (d: string) => string;
}) {
  const t = useTranslations("admin.evolution");
  const stepLabel = useStepLabel();

  const title = step.reachedAt
    ? step.estimated
      ? t("estimatedOn", { date: formatDate(step.reachedAt) })
      : step.done
        ? t("reachedOn", { date: formatDate(step.reachedAt) })
        : t("undone", { date: formatDate(step.reachedAt) })
    : isNext
      ? t("nextStep")
      : t("todo");

  // Date affichée seulement si elle est exacte : les dates estimées restent au survol.
  const shortDate =
    step.done && step.reachedAt && !step.estimated
      ? formatShort(step.reachedAt)
      : null;
  const extra =
    step.key === "photos" && !step.done
      ? t("photosCount", { count: row.counts.photos })
      : null;

  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
        step.done
          ? "border-[#D6E3D8] bg-[#F0F4F1] text-[#3d5a46]"
          : isNext
            ? "border-amber-300 bg-amber-50 font-medium text-amber-900"
            : step.reachedAt
              ? "border-amber-200 bg-white text-amber-800"
              : step.level === "required"
                ? "border-slate-200 bg-white text-slate-600"
                : "border-dashed border-slate-200 bg-white text-slate-400",
      )}
    >
      {step.done ? (
        <Check className="h-3 w-3" />
      ) : step.reachedAt ? (
        <AlertTriangle className="h-3 w-3" />
      ) : (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            isNext ? "bg-amber-500" : "bg-slate-300",
          )}
        />
      )}
      {stepLabel(step.key)}
      {extra && <span className="opacity-70">{extra}</span>}
      {shortDate && <span className="opacity-60">· {shortDate}</span>}
    </span>
  );
}

function History({
  events,
  steps,
  formatDateTime,
}: {
  events: OnboardingTimelineEvent[];
  steps: OnboardingStepState[];
  formatDateTime: (d: string) => string;
}) {
  const t = useTranslations("admin.evolution");
  const stepLabel = useStepLabel();
  const [open, setOpen] = useState(false);

  // Les jalons à date estimée sont regroupés en une ligne au lieu d'un événement chacun.
  const dated = events.filter((e) => !(e.type === "milestone" && e.estimated));
  const estimated = steps.filter((s) => s.done && s.estimated).map((s) => stepLabel(s.key));

  const describe = (event: OnboardingTimelineEvent) => {
    switch (event.type) {
      case "prospect": {
        const known = KNOWN_SOURCES.find((s) => s === event.source);
        const source = known
          ? t(`sources.${known}`)
          : t("sources.other", { source: event.source ?? "—" });
        return [t("events.prospect", { source }), event.campaign].filter(Boolean).join(" · ");
      }
      case "prospectMessage":
        return t("events.prospectMessage", {
          step: event.step ?? "",
          channels: (event.channels ?? []).join(" + "),
        });
      case "signup":
        return [t("events.signup"), event.campaign].filter(Boolean).join(" · ");
      default:
        return stepLabel(event.step ?? "");
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        {t("history", { count: dated.length })}
      </button>
      {open && (
        <div className="mt-2 space-y-1 border-l border-slate-200 pl-3">
          {dated.length === 0 && <p className="text-xs text-slate-500">{t("noHistory")}</p>}
          {dated.map((event, index) => (
            <p key={index} className="text-xs text-slate-700">
              <span className="mr-2 tabular-nums text-slate-400">{formatDateTime(event.at)}</span>
              {describe(event)}
            </p>
          ))}
          {estimated.length > 0 && (
            <p className="text-xs text-slate-500" title={t("estimatedHint")}>
              {t("beforeTracking", { steps: estimated.join(", ") })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function SalonEvolutionPanel({ salonId }: { salonId: string }) {
  const t = useTranslations("admin.evolution");
  const tActivation = useTranslations("admin.activation");
  const locale = useLocale();
  const blockedLabel = useBlockedReasonLabel();
  const stripeReason = useStripeReason();
  const { data, isLoading, isError } = useGetAdminSalonOnboarding(salonId);

  const dl = dayjsLocale(locale);
  const formatDate = (d: string) => dayjs(d).locale(dl).format("D MMM YYYY");
  const formatShort = (d: string) => dayjs(d).locale(dl).format("D MMM");
  const formatDateTime = (d: string) => dayjs(d).locale(dl).format("D MMM YYYY, HH:mm");

  const salon = data?.salon;
  const progress = salon ? Math.round((salon.requiredDone / salon.requiredTotal) * 100) : 0;
  const alerts: string[] = salon
    ? [
        ...salon.blockedReasons.map(blockedLabel),
        ...(salon.stripe.disabledReason
          ? [t("stripeIssue", { reason: stripeReason(salon.stripe.disabledReason) })]
          : []),
        ...(salon.stripe.requirementsDue > 0
          ? [t("stripeItems", { count: salon.stripe.requirementsDue })]
          : []),
      ]
    : [];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* Synthèse */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <TrendingUp className="h-4 w-4 text-[#53745D]" />
        <h3 className="text-sm font-semibold text-slate-900">{t("title")}</h3>
        {salon && <StageBadge stage={salon.stage} />}
        {salon && (
          <span className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
              <span className="block h-full rounded-full bg-[#53745D]" style={{ width: `${progress}%` }} />
            </span>
            {tActivation("requiredProgress", { done: salon.requiredDone, total: salon.requiredTotal })}
            {" · "}
            {tActivation("daysSince", { days: salon.daysSinceSignup })}
          </span>
        )}
        <Link
          href="/admin/activation"
          className="ml-auto text-xs font-medium text-[#53745D] hover:underline"
        >
          {t("seeAll")}
        </Link>
      </div>

      {isLoading && <Skeleton className="mt-3 h-16 w-full" />}
      {isError && <p className="mt-3 text-sm text-red-600">{t("error")}</p>}

      {data && salon && (
        <div className="mt-3 space-y-3">
          {alerts.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {alerts.join(" · ")}
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {salon.steps.map((step) => (
              <StepChip
                key={step.key}
                step={step}
                row={salon}
                isNext={step.key === salon.nextStep}
                formatDate={formatDate}
                formatShort={formatShort}
              />
            ))}
          </div>

          <History events={data.timeline} steps={salon.steps} formatDateTime={formatDateTime} />
        </div>
      )}
    </section>
  );
}
