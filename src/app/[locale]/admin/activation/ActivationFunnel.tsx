"use client";

import { useStepLabel } from "@/app/components/onboarding/onboardingLabels";
import type { OnboardingStepKey, OnboardingSummary } from "@/app/data/services";
import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * Avancement des salons par étape d'activation.
 *
 * Les étapes sont comptées indépendamment (un salon peut avoir ses photos sans
 * profil complet, l'acompte activé sans Stripe actif) : ce n'est pas un
 * entonnoir, les barres ne décroissent pas forcément. On les regroupe donc par
 * niveau, comme le serveur (kori-server SalonOnboardingService.ONBOARDING_STEPS),
 * chaque barre étant rapportée au nombre total de salons de la période, et on
 * signale l'étape indispensable la moins atteinte.
 */

type Level = "required" | "recommended" | "goal";

const STEP_LEVELS: Array<{ level: Level; steps: OnboardingStepKey[] }> = [
  { level: "required", steps: ["profile", "photos", "services", "stripeStarted", "stripeActive"] },
  { level: "recommended", steps: ["miniSiteShared", "depositEnabled"] },
  { level: "goal", steps: ["firstBooking", "firstReview"] },
];

/** Une seule teinte (magnitude) ; le niveau se lit par le regroupement, pas par la couleur. */
const BAR = "bg-[#53745D]";

function StepRow({
  label,
  count,
  total,
  highlighted,
}: {
  label: string;
  count: number;
  total: number;
  highlighted: boolean;
}) {
  const t = useTranslations("admin.activation.funnel");
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  const remaining = Math.max(total - count, 0);
  const tooltip = t("tooltip", { label, count, total, pct, remaining });

  return (
    <li
      className={cn(
        "group relative grid grid-cols-[minmax(120px,190px)_1fr_auto] items-center gap-4 rounded-lg px-2 py-2 transition-colors hover:bg-slate-50",
        highlighted && "bg-amber-50/60 hover:bg-amber-50",
      )}
      aria-label={tooltip}
    >
      <span className="flex items-center gap-1.5 truncate text-sm text-slate-700">
        {highlighted && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />}
        <span className="truncate">{label}</span>
      </span>

      {/* Piste discrète + barre à extrémité arrondie, ancrée à gauche ; 2 px minimum pour 1 salon. */}
      <span className="relative h-3 rounded-full bg-slate-100">
        {count > 0 && (
          <span
            className={cn("absolute inset-y-0 left-0 rounded-[4px]", BAR)}
            style={{ width: `max(${pct}%, 6px)` }}
          />
        )}
      </span>

      <span className="w-[112px] text-right text-sm tabular-nums">
        <span className="font-semibold text-slate-900">{count}</span>
        <span className="text-slate-400"> / {total}</span>
        <span className="ml-2 inline-block w-10 text-slate-500">{pct} %</span>
      </span>

      {/* Infobulle au survol */}
      <span
        role="tooltip"
        className="pointer-events-none absolute -top-9 right-2 z-10 hidden whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block"
      >
        {t("tooltipShort", { count, total, remaining })}
      </span>
    </li>
  );
}

export function ActivationFunnel({ summary, periodDays }: { summary: OnboardingSummary; periodDays: number }) {
  const t = useTranslations("admin.activation");
  const stepLabel = useStepLabel();
  const total = summary.salons;

  // Étape indispensable la moins atteinte : le principal point de blocage.
  const required = STEP_LEVELS[0].steps;
  const blocker = required.reduce<OnboardingStepKey | null>((worst, key) => {
    if (summary.stepCounts[key] >= total) return worst;
    if (!worst || summary.stepCounts[key] < summary.stepCounts[worst]) return key;
    return worst;
  }, null);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{t("funnelTitle")}</h3>
        <p className="text-xs text-slate-500">{t("funnel.subtitle", { total, days: periodDays })}</p>
      </div>

      {blocker && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <p>
            {t("funnel.mainBlocker", {
              step: stepLabel(blocker),
              count: summary.stepCounts[blocker],
              total,
              remaining: total - summary.stepCounts[blocker],
            })}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {STEP_LEVELS.map(({ level, steps }) => (
          <div key={level}>
            <p className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {t(`levels.${level}`)}
            </p>
            <ul className="space-y-0.5">
              {steps.map((key) => (
                <StepRow
                  key={key}
                  label={stepLabel(key)}
                  count={summary.stepCounts[key] ?? 0}
                  total={total}
                  highlighted={key === blocker}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>

      <p className="mt-4 px-2 text-xs text-slate-400">{t("funnel.note")}</p>
    </section>
  );
}
