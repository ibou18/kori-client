"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import {
  ONBOARDING_STEP_KEYS,
  StageBadge,
  useBlockedReasonLabel,
  useStepLabel,
} from "@/app/components/onboarding/onboardingLabels";
import { useGetAdminOnboarding } from "@/app/data/hooks";
import type { OnboardingStage, SalonOnboardingRow } from "@/app/data/services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dayjsLocale } from "@/i18n/format";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ADMIN } from "@/shared/constantes";
import dayjs from "dayjs";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useDeferredValue, useMemo, useState } from "react";

/**
 * Activation des salons : entonnoir, indicateurs du plan et liste des salons,
 * bloqués en tête. kori-server docs/PROSPECTS_META.md, « Suivi de l'évolution
 * des salons ». Le détail d'un salon est sur sa fiche (bloc « Évolution »).
 */

const PAGE_SIZE = 25;
const PERIODS = ["30", "90", "180", "365"] as const;
const STAGES: Array<OnboardingStage | "all"> = ["all", "BLOCKED", "IN_PROGRESS", "ACTIVE"];
const TEAM_ROLES = [ADMIN, "SUPPORT"];

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function StepDots({ row }: { row: SalonOnboardingRow }) {
  const stepLabel = useStepLabel();
  return (
    <div className="flex gap-1">
      {row.steps.map((step) => (
        <span
          key={step.key}
          title={stepLabel(step.key)}
          className={cn(
            "h-2.5 w-2.5 rounded-full",
            step.done
              ? "bg-[#53745D]"
              : step.level === "required"
                ? "bg-slate-300"
                : "bg-slate-100 ring-1 ring-inset ring-slate-300",
          )}
        />
      ))}
    </div>
  );
}

export default function ActivationPage() {
  const t = useTranslations("admin.activation");
  const locale = useLocale();
  const router = useRouter();
  const stepLabel = useStepLabel();
  const blockedLabel = useBlockedReasonLabel();
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isTeam = !!role && TEAM_ROLES.includes(role);

  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("90");
  const [stage, setStage] = useState<OnboardingStage | "all">("all");
  const [campaign, setCampaign] = useState("");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [page, setPage] = useState(0);

  const { data, isLoading, isError } = useGetAdminOnboarding({
    days: Number(period),
    stage: stage === "all" ? undefined : stage,
    campaign: campaign || undefined,
    search: deferredSearch || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    enabled: isTeam,
  });

  const campaigns = useMemo(() => {
    const set = new Set<string>();
    data?.salons.forEach((s) => s.campaign?.utmCampaign && set.add(s.campaign.utmCampaign));
    if (campaign) set.add(campaign);
    return [...set].sort();
  }, [data, campaign]);

  const resetPage = <T,>(setter: (v: T) => void) => (value: T) => {
    setter(value);
    setPage(0);
  };

  if (!session) return <p className="mt-10 text-center">{t("loginRequired")}</p>;
  if (!isTeam) {
    return (
      <PageWrapper title={t("title")}>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {t("adminOnly")}
        </p>
      </PageWrapper>
    );
  }

  const summary = data?.summary;
  const total = data?.pagination.total ?? 0;
  const rate = (r?: { eligible: number; reached: number }) =>
    r && r.eligible > 0 ? `${Math.round((r.reached / r.eligible) * 100)} %` : t("kpi.none");
  const dl = dayjsLocale(locale);

  return (
    <PageWrapper title={t("title")} description={t("subtitle")}>
      <div className="space-y-6">
        {/* Filtres */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => resetPage(setPeriod)(e.target.value as (typeof PERIODS)[number])}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm"
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {t(`period.${p}`)}
              </option>
            ))}
          </select>
          <select
            value={campaign}
            onChange={(e) => resetPage(setCampaign)(e.target.value)}
            className="h-9 max-w-[220px] rounded-md border border-input bg-white px-3 text-sm"
          >
            <option value="">{t("campaignAll")}</option>
            {campaigns.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Input
            value={search}
            onChange={(e) => resetPage(setSearch)(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="h-9 w-[260px] bg-white"
          />
          <div className="ml-auto flex rounded-lg border border-slate-200 bg-white p-0.5">
            {STAGES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => resetPage(setStage)(s)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm",
                  stage === s ? "bg-[#53745D] text-white" : "text-slate-600 hover:bg-slate-50",
                )}
              >
                {t(`stage.${s}`)}
                {summary && s !== "all" && (
                  <span className="ml-1.5 tabular-nums opacity-80">{summary.stages[s]}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {isError && <p className="text-sm text-red-600">{t("error")}</p>}

        {/* Indicateurs */}
        {isLoading && !summary ? (
          <Skeleton className="h-24 w-full" />
        ) : summary ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi label={t("kpi.salons")} value={String(summary.salons)} />
            <Kpi label={t("kpi.active")} value={String(summary.stages.ACTIVE)} hint={t("activeHint")} />
            <Kpi label={t("kpi.blocked")} value={String(summary.stages.BLOCKED)} />
            <Kpi
              label={t("kpi.stripeD7")}
              value={rate(summary.stripeActiveD7)}
              hint={t("kpi.stripeHint", summary.stripeActiveD7)}
            />
            <Kpi
              label={t("kpi.stripeD14")}
              value={rate(summary.stripeActiveD14)}
              hint={t("kpi.stripeHint", summary.stripeActiveD14)}
            />
            <Kpi
              label={t("kpi.medianBooking")}
              value={
                summary.medianDaysToFirstBooking === null
                  ? t("kpi.none")
                  : t("kpi.days", { days: Math.round(summary.medianDaysToFirstBooking) })
              }
            />
          </div>
        ) : null}

        {/* Entonnoir */}
        {summary && summary.salons > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">{t("funnelTitle")}</h3>
            <ul className="space-y-2">
              {ONBOARDING_STEP_KEYS.map((key) => {
                const count = summary.stepCounts[key];
                const pct = Math.round((count / summary.salons) * 100);
                return (
                  <li key={key} className="grid grid-cols-[170px_1fr_80px] items-center gap-3 text-sm">
                    <span className="truncate text-slate-700">{stepLabel(key)}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <span
                        className="block h-full rounded-full bg-[#53745D]"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="text-right tabular-nums text-slate-600">
                      {count} · {pct} %
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Liste */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("columns.salon")}</TableHead>
                <TableHead>{t("columns.signup")}</TableHead>
                <TableHead>{t("columns.progress")}</TableHead>
                <TableHead>{t("columns.next")}</TableHead>
                <TableHead>{t("columns.status")}</TableHead>
                <TableHead>{t("columns.campaign")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.salons.map((row) => (
                <TableRow
                  key={row.salonId}
                  className="cursor-pointer"
                  onClick={() => router.push(`/admin/salons/${row.salonId}`)}
                >
                  <TableCell>
                    <p className="font-medium text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.owner?.email}</p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-slate-600">
                    {dayjs(row.createdAt).locale(dl).format("D MMM YYYY")}
                    <span className="block text-xs text-slate-400">
                      {t("daysSince", { days: row.daysSinceSignup })}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StepDots row={row} />
                    <span className="mt-1 block text-xs text-slate-500">
                      {t("requiredProgress", { done: row.requiredDone, total: row.requiredTotal })}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {row.nextStep ? stepLabel(row.nextStep) : t("allDone")}
                  </TableCell>
                  <TableCell>
                    <StageBadge stage={row.stage} />
                    {row.blockedReasons.map((reason) => (
                      <span key={reason} className="mt-1 block text-xs text-red-700">
                        {blockedLabel(reason)}
                      </span>
                    ))}
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate text-xs text-slate-500">
                    {row.campaign?.utmCampaign ?? t("noCampaign")}
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && data && data.salons.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    {t("empty")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {total > PAGE_SIZE && (
          <div className="flex items-center justify-end gap-3 text-sm text-slate-600">
            <span>
              {t("pageInfo", {
                from: page * PAGE_SIZE + 1,
                to: Math.min(total, (page + 1) * PAGE_SIZE),
                total,
              })}
            </span>
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
              {t("previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={(page + 1) * PAGE_SIZE >= total}
              onClick={() => setPage(page + 1)}
            >
              {t("next")}
            </Button>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
