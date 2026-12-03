"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { CustomPagination } from "@/app/components/CustomPagination";
import {
  useGetAdminAcquisitionSalons,
  useGetAdminAcquisitionSummary,
} from "@/app/data/hooks";
import type {
  AcquisitionCampaignSummary,
  AcquisitionSalonRow,
} from "@/app/data/services";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ADMIN } from "@/shared/constantes";
import {
  campaignKey,
  campaignLabel,
  periodRange,
  percent,
  type CampaignPeriod,
} from "@/utils/campaignStats";
import dayjs from "dayjs";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";

const SALONS_PER_PAGE = 20;

const PERIODS: { value: CampaignPeriod; label: string }[] = [
  { value: "7", label: "7 derniers jours" },
  { value: "30", label: "30 derniers jours" },
  { value: "90", label: "90 derniers jours" },
  { value: "all", label: "Depuis le début" },
];

type SelectedCampaign = Pick<
  AcquisitionCampaignSummary,
  "utmSource" | "utmMedium" | "utmCampaign"
>;

function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-gray-900">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

function SourceBadge({
  source,
  medium,
}: {
  source: string | null;
  medium: string | null;
}) {
  if (!source && !medium) return null;
  return (
    <Badge variant="secondary" className="font-normal">
      {[source, medium].filter(Boolean).join(" · ")}
    </Badge>
  );
}

export default function CampaignsPage() {
  const { data: session } = useSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === ADMIN;

  const [period, setPeriod] = useState<CampaignPeriod>("30");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<SelectedCampaign | null>(null);
  const [page, setPage] = useState(1);

  // Recalculé au changement de période seulement : la borne reste stable entre
  // deux rendus, sinon la clé de cache changerait à chaque milliseconde.
  const range = useMemo(() => periodRange(period), [period]);

  const { data: summaryData, isLoading: summaryLoading } =
    useGetAdminAcquisitionSummary({ ...range, enabled: isAdmin });
  const summary = summaryData?.data;

  const { data: salonsData, isLoading: salonsLoading } =
    useGetAdminAcquisitionSalons({
      ...range,
      ...(selected
        ? { source: selected.utmSource, campaign: selected.utmCampaign }
        : {}),
      limit: SALONS_PER_PAGE,
      offset: (page - 1) * SALONS_PER_PAGE,
      enabled: isAdmin,
    });
  const salons = salonsData?.data ?? [];
  const salonsTotal = salonsData?.pagination?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(salonsTotal / SALONS_PER_PAGE));

  const toggle = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const selectCampaign = (campaign: SelectedCampaign | null) => {
    setSelected(campaign);
    setPage(1);
  };

  if (!session) {
    return (
      <p className="mt-10 text-center">
        Connexion requise pour accéder à cette page.
      </p>
    );
  }

  if (!isAdmin) {
    return (
      <PageWrapper title="Campagnes">
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Cette section est réservée aux administrateurs Korí.
        </p>
      </PageWrapper>
    );
  }

  const totals = summary?.totals;
  const campaigns = summary?.campaigns ?? [];

  return (
    <PageWrapper
      title="Campagnes"
      description="Salons inscrits sur le web, regroupés par campagne publicitaire (paramètres UTM)."
    >
      <div className="mb-6 w-full space-y-2 sm:w-60">
        <Label>Période</Label>
        <Select
          value={period}
          onValueChange={(v) => {
            setPeriod(v as CampaignPeriod);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIODS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryLoading || !totals ? (
          [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[92px]" />)
        ) : (
          <>
            <StatTile
              label="Prospects (étape 1)"
              value={totals.prospects ?? 0}
              hint="Email et téléphone laissés sur /inscription, salon créé ou non"
            />
            <StatTile
              label="Salons inscrits"
              value={totals.salons}
              hint="Web, app et invitations"
            />
            <StatTile
              label="Via une campagne"
              value={totals.attributed}
              hint={`${percent(totals.attributed, totals.salons)} des inscriptions`}
            />
            <StatTile
              label="Sans campagne"
              value={totals.unattributed}
              hint="Direct, référencement, app, invitation"
            />
          </>
        )}
      </div>

      <h2 className="mb-3 text-lg font-semibold text-gray-900">
        Par campagne
      </h2>
      <div className="mb-10 overflow-hidden rounded-lg border bg-white shadow-sm">
        {summaryLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            Aucune inscription via une campagne sur cette période.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[240px]">Campagne</TableHead>
                  <TableHead
                    className="w-[110px] text-right"
                    title="Personnes ayant franchi l'étape 1 de /inscription (compté depuis décembre 2026)"
                  >
                    Prospects
                  </TableHead>
                  <TableHead className="w-[110px] text-right">
                    Inscriptions
                  </TableHead>
                  <TableHead
                    className="w-[150px] text-right"
                    title="Salons ayant terminé l'activation de l'encaissement Stripe"
                  >
                    Encaissement activé
                  </TableHead>
                  <TableHead className="w-[190px]">Période</TableHead>
                  <TableHead className="w-[120px] text-right" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign) => {
                  const key = campaignKey(campaign);
                  const isOpen = expanded.has(key);
                  const isSelected =
                    selected !== null && campaignKey(selected) === key;
                  return (
                    <Fragment key={key}>
                      <TableRow className={cn(isSelected && "bg-[#F1F6F2]")}>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() => toggle(key)}
                            className="flex items-start gap-2 text-left"
                            aria-expanded={isOpen}
                          >
                            {isOpen ? (
                              <ChevronDown className="mt-0.5 size-4 shrink-0 text-gray-500" />
                            ) : (
                              <ChevronRight className="mt-0.5 size-4 shrink-0 text-gray-500" />
                            )}
                            <span className="space-y-1">
                              <span
                                className={cn(
                                  "block font-medium",
                                  campaign.utmCampaign
                                    ? "text-gray-900"
                                    : "italic text-gray-500",
                                )}
                              >
                                {campaignLabel(campaign)}
                              </span>
                              <SourceBadge
                                source={campaign.utmSource}
                                medium={campaign.utmMedium}
                              />
                            </span>
                          </button>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-gray-700">
                          {campaign.prospects ?? 0}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {campaign.signups}{" "}
                          {(campaign.prospects ?? 0) > 0 && (
                            <span
                              className="text-xs font-normal text-gray-500"
                              title="Inscriptions rapportées aux prospects"
                            >
                              ({percent(campaign.signups, campaign.prospects)})
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {campaign.chargesEnabled}{" "}
                          <span className="text-xs text-gray-500">
                            ({percent(campaign.chargesEnabled, campaign.signups)})
                          </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-gray-600">
                          {dayjs(campaign.firstAt).format("DD MMM")} →{" "}
                          {dayjs(campaign.lastAt).format("DD MMM YYYY")}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant={isSelected ? "secondary" : "ghost"}
                            size="sm"
                            onClick={() =>
                              selectCampaign(isSelected ? null : campaign)
                            }
                          >
                            {isSelected ? "Affichés" : "Voir les salons"}
                          </Button>
                        </TableCell>
                      </TableRow>
                      {isOpen &&
                        campaign.ads.map((ad) => (
                          <TableRow
                            key={`${key}:${ad.utmContent ?? ""}`}
                            className="bg-gray-50/60 hover:bg-gray-50/60"
                          >
                            <TableCell className="pl-12 text-sm">
                              <span className="text-gray-500">Annonce </span>
                              {ad.utmContent ? (
                                <span className="font-mono text-gray-800">
                                  {ad.utmContent}
                                </span>
                              ) : (
                                <span className="italic text-gray-500">
                                  non renseignée
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums text-gray-700">
                              {ad.prospects ?? 0}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums">
                              {ad.signups}
                            </TableCell>
                            <TableCell className="text-right text-sm tabular-nums">
                              {ad.chargesEnabled}
                            </TableCell>
                            <TableCell />
                            <TableCell />
                          </TableRow>
                        ))}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-900">
          Salons inscrits via une campagne
        </h2>
        {selected && (
          <Badge
            variant="secondary"
            className="gap-1 py-1 pl-2.5 pr-1 font-normal"
          >
            {campaignLabel(selected)}
            <button
              type="button"
              onClick={() => selectCampaign(null)}
              className="rounded-full p-0.5 hover:bg-gray-300/60"
              aria-label="Retirer le filtre de campagne"
            >
              <X className="size-3.5" />
            </button>
          </Badge>
        )}
        <span className="text-sm text-gray-600">
          {salonsTotal} salon{salonsTotal !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
        {salonsLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : salons.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            Aucun salon sur cette période.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Salon</TableHead>
                    <TableHead className="min-w-[180px]">Contact</TableHead>
                    <TableHead className="min-w-[200px]">
                      Campagne / annonce
                    </TableHead>
                    <TableHead className="w-[130px]">Encaissement</TableHead>
                    <TableHead className="w-[120px]">Inscrit le</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salons.map((row: AcquisitionSalonRow) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <Link
                          href={`/admin/salons/${row.salonId}`}
                          className="font-medium text-gray-900 hover:underline"
                        >
                          {row.salonName}
                        </Link>
                        {row.salonCity && (
                          <p className="text-xs text-gray-500">
                            {row.salonCity}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        <p className="max-w-[220px] truncate" title={row.salonEmail}>
                          {row.salonEmail}
                        </p>
                        <p className="tabular-nums">{row.salonPhone}</p>
                      </TableCell>
                      <TableCell className="text-sm">
                        <p className="text-gray-900">{campaignLabel(row)}</p>
                        <p className="text-xs text-gray-500">
                          {[row.utmSource, row.utmContent]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </p>
                      </TableCell>
                      <TableCell>
                        {row.chargesEnabled ? (
                          <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
                            Activé
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="font-normal">
                            Pas encore
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-gray-600">
                        {dayjs(row.createdAt).format("DD MMM YYYY")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {totalPages > 1 && (
              <div className="flex justify-center border-t p-4">
                <CustomPagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </div>
    </PageWrapper>
  );
}
