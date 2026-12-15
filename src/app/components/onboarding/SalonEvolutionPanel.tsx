"use client";

import { useGetAdminSalonOnboarding } from "@/app/data/hooks";
import type {
  OnboardingStepState,
  OnboardingTimelineEvent,
} from "@/app/data/services";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { dayjsLocale } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import dayjs from "dayjs";
import { AlertTriangle, CheckCircle2, Circle, TrendingUp } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StageBadge, useBlockedReasonLabel, useStepLabel } from "./onboardingLabels";

/**
 * Évolution de l'activation d'un salon, pour l'admin : les 9 étapes avec leur
 * date de première validation, puis la frise depuis le premier contact.
 * kori-server docs/PROSPECTS_META.md, « Suivi de l'évolution des salons ».
 */

const KNOWN_SOURCES = ["meta_lead_form", "inscription_web", "landing_page"] as const;

function StepRow({ step, formatDate }: { step: OnboardingStepState; formatDate: (d: string) => string }) {
  const t = useTranslations("admin.evolution");
  const tLevel = useTranslations("admin.activation.levels");
  const stepLabel = useStepLabel();

  let detail: string;
  if (step.done && step.reachedAt) {
    detail = step.estimated
      ? t("estimatedOn", { date: formatDate(step.reachedAt) })
      : t("reachedOn", { date: formatDate(step.reachedAt) });
  } else if (!step.done && step.reachedAt) {
    detail = t("undone", { date: formatDate(step.reachedAt) });
  } else {
    detail = t("todo");
  }

  return (
    <li className="flex items-start gap-3 py-2">
      {step.done ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      ) : step.reachedAt ? (
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
      ) : (
        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm", step.done ? "text-slate-900" : "text-slate-600")}>
          {stepLabel(step.key)}
          <span className="ml-2 text-xs text-slate-400">{tLevel(step.level)}</span>
        </p>
        <p
          className="text-xs text-slate-500"
          title={step.estimated ? t("estimatedHint") : undefined}
        >
          {detail}
        </p>
      </div>
    </li>
  );
}

function TimelineItem({
  event,
  formatDateTime,
}: {
  event: OnboardingTimelineEvent;
  formatDateTime: (d: string) => string;
}) {
  const t = useTranslations("admin.evolution");
  const stepLabel = useStepLabel();

  let title: string;
  const details: string[] = [];
  switch (event.type) {
    case "prospect": {
      const known = KNOWN_SOURCES.find((s) => s === event.source);
      title = t("events.prospect", {
        source: known
          ? t(`sources.${known}`)
          : t("sources.other", { source: event.source ?? "—" }),
      });
      if (event.campaign) details.push(t("campaign", { campaign: event.campaign }));
      if (event.ad) details.push(t("ad", { ad: event.ad }));
      break;
    }
    case "prospectMessage":
      title = t("events.prospectMessage", {
        step: event.step ?? "",
        channels: (event.channels ?? []).join(" + "),
      });
      break;
    case "signup":
      title = t("events.signup");
      if (event.campaign) details.push(t("campaign", { campaign: event.campaign }));
      break;
    default:
      title = t("events.milestone", { step: stepLabel(event.step ?? "") });
  }

  return (
    <li className="relative pb-4 pl-4 last:pb-0">
      <span
        className={cn(
          "absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full",
          event.type === "milestone" ? "bg-[#53745D]" : "bg-slate-300",
        )}
      />
      <p className="text-sm text-slate-900">{title}</p>
      <p className="text-xs text-slate-500">
        {event.estimated ? t("estimatedOn", { date: formatDateTime(event.at) }) : formatDateTime(event.at)}
        {details.length > 0 && ` · ${details.join(" · ")}`}
      </p>
    </li>
  );
}

export function SalonEvolutionPanel({ salonId }: { salonId: string }) {
  const t = useTranslations("admin.evolution");
  const tActivation = useTranslations("admin.activation");
  const locale = useLocale();
  const blockedLabel = useBlockedReasonLabel();
  const { data, isLoading, isError } = useGetAdminSalonOnboarding(salonId);

  const formatDate = (d: string) => dayjs(d).locale(dayjsLocale(locale)).format("D MMM YYYY");
  const formatDateTime = (d: string) =>
    dayjs(d).locale(dayjsLocale(locale)).format("D MMM YYYY, HH:mm");

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F4F1] text-[#53745D]">
          <TrendingUp className="h-4 w-4" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{t("title")}</h3>
        {data && <StageBadge stage={data.salon.stage} />}
        {data && (
          <span className="text-xs text-slate-500">
            {tActivation("daysSince", { days: data.salon.daysSinceSignup })} ·{" "}
            {tActivation("requiredProgress", {
              done: data.salon.requiredDone,
              total: data.salon.requiredTotal,
            })}
          </span>
        )}
        <Link
          href="/admin/activation"
          className="ml-auto text-xs font-medium text-[#53745D] hover:underline"
        >
          {t("seeAll")}
        </Link>
      </div>

      {isLoading && <Skeleton className="h-40 w-full" />}
      {isError && <p className="text-sm text-red-600">{t("error")}</p>}

      {data && (
        <div className="space-y-4">
          {data.salon.blockedReasons.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.salon.blockedReasons.map((reason) => (
                <span
                  key={reason}
                  className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
                >
                  {blockedLabel(reason)}
                </span>
              ))}
            </div>
          )}
          {(data.salon.stripe.requirementsDue > 0 || data.salon.stripe.disabledReason) && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {data.salon.stripe.requirementsDue > 0 &&
                t("stripeRequirements", { count: data.salon.stripe.requirementsDue })}
              {data.salon.stripe.requirementsDue > 0 && data.salon.stripe.disabledReason && " · "}
              {data.salon.stripe.disabledReason &&
                t("stripeDisabled", { reason: data.salon.stripe.disabledReason })}
            </p>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {t("stepsTitle")}
              </p>
              <ul className="divide-y divide-slate-100">
                {data.salon.steps.map((step) => (
                  <StepRow key={step.key} step={step} formatDate={formatDate} />
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                {t("timelineTitle")}
              </p>
              <ol className="border-l border-slate-200 pl-0">
                {data.timeline.map((event, index) => (
                  <TimelineItem key={index} event={event} formatDateTime={formatDateTime} />
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
