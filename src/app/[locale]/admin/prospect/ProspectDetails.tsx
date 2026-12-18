"use client";

import { getSalonTypeText } from "@/app/[locale]/admin/mes-services/components/serviceForm";
import { useGetNurtureStatus } from "@/app/data/hooks";
import { GET_CRM_NOTES } from "@/shared/constantes";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { intlLocale } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { message } from "antd";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BellOff,
  CalendarClock,
  Copy,
  FlaskConical,
  History,
  Mail,
  Megaphone,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ProspectNotes } from "./ProspectNotes";

/** Statuts d'un prospect, dans l'ordre du suivi commercial. */
export const PROSPECT_STATUS_VALUES = [
  "NEW",
  "CONTACTED",
  "INTERESTED",
  "IN_PROGRESS",
  "CONVERTED",
  "NOT_INTERESTED",
  "INVALID",
] as const;
type ProspectStatus = (typeof PROSPECT_STATUS_VALUES)[number];

const STATUS_STYLES: Record<ProspectStatus, string> = {
  NEW: "border-blue-200 bg-blue-50 text-blue-800",
  CONTACTED: "border-purple-200 bg-purple-50 text-purple-800",
  INTERESTED: "border-green-200 bg-green-50 text-green-800",
  IN_PROGRESS: "border-yellow-200 bg-yellow-50 text-yellow-800",
  CONVERTED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  NOT_INTERESTED: "border-gray-200 bg-gray-50 text-gray-700",
  INVALID: "border-red-200 bg-red-50 text-red-800",
};

const isStatus = (s: string): s is ProspectStatus =>
  (PROSPECT_STATUS_VALUES as readonly string[]).includes(s);

const TO_CONTACT_REASONS = ["NOT_REGISTERED_AFTER_J7", "NURTURE_SEND_FAILED"] as const;
const MESSAGE_STATUSES = ["SENT", "SKIPPED", "FAILED", "SENDING"] as const;
type MessageStatus = (typeof MESSAGE_STATUSES)[number];

const MESSAGE_DOT: Record<MessageStatus, string> = {
  SENT: "bg-emerald-500",
  SKIPPED: "bg-slate-300",
  FAILED: "bg-red-500",
  SENDING: "bg-amber-400",
};

export interface ProspectDetailsData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  indicatif: string;
  businessName?: string | null;
  city?: string | null;
  services: string[];
  source: string;
  status: string;
  notes?: string;
  contactedAt?: string;
  convertedAt?: string;
  utmCampaign?: string | null;
  utmContent?: string | null;
  adsetName?: string | null;
  toContactAt?: string | null;
  toContactReason?: string | null;
  unsubscribedAt?: string | null;
  nurtureStartedAt?: string | null;
  language?: string | null;
  messages?: Array<{
    step: string;
    status: string;
    channels: string[];
    sentAt: string | null;
    // Suivi Resend (webhook), absent sur les serveurs plus anciens
    deliveredAt?: string | null;
    openedAt?: string | null;
    openCount?: number;
    clickedAt?: string | null;
    clickCount?: number;
    bouncedAt?: string | null;
    complainedAt?: string | null;
  }>;
  createdAt: string;
}

/** Numéro nord-américain en E.164 → « +1 514 824-2966 » ; sinon tel quel. */
function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

/** Téléphone composable : préfixe l'indicatif s'il n'est pas déjà dans le numéro. */
function dialablePhone(p: Pick<ProspectDetailsData, "phone" | "indicatif">): string {
  const phone = (p.phone || "").trim();
  if (phone.startsWith("+") || !p.indicatif) return phone;
  return `${p.indicatif}${phone}`.replace(/\s/g, "");
}

function Card({
  title,
  icon: Icon,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-slate-200 bg-white p-4", className)}>
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F0F4F1] text-[#53745D]">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </section>
  );
}

type TrackedMessage = NonNullable<ProspectDetailsData["messages"]>[number];

/**
 * Suivi Resend d'une relance (webhook) : reçu, ouvert, cliqué, rebond, spam.
 * Rien n'est affiché tant qu'aucun événement n'est arrivé (relances envoyées
 * avant la mise en place du suivi comprises). Date exacte au survol.
 */
function EmailTracking({
  message: m,
  formatDateTime,
}: {
  message: TrackedMessage;
  formatDateTime: (value: string) => string;
}) {
  const t = useTranslations("admin.prospects.details.tracking");
  const chips: Array<{ key: string; label: string; at: string; tone: string }> = [];
  if (m.bouncedAt) {
    chips.push({ key: "bounced", label: t("bounced"), at: m.bouncedAt, tone: "border-red-200 bg-red-50 text-red-700" });
  } else if (m.deliveredAt) {
    chips.push({ key: "delivered", label: t("delivered"), at: m.deliveredAt, tone: "border-slate-200 bg-slate-50 text-slate-700" });
  }
  if (m.openedAt) {
    chips.push({
      key: "opened",
      label: (m.openCount ?? 0) > 1 ? t("openedCount", { count: m.openCount ?? 0 }) : t("opened"),
      at: m.openedAt,
      tone: "border-blue-200 bg-blue-50 text-blue-700",
    });
  }
  if (m.clickedAt) {
    chips.push({
      key: "clicked",
      label: (m.clickCount ?? 0) > 1 ? t("clickedCount", { count: m.clickCount ?? 0 }) : t("clicked"),
      at: m.clickedAt,
      tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
    });
  }
  if (m.complainedAt) {
    chips.push({ key: "complained", label: t("complained"), at: m.complainedAt, tone: "border-red-200 bg-red-50 text-red-700" });
  }
  if (chips.length === 0) return null;
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {chips.map((c) => (
        <span
          key={c.key}
          title={t("at", { date: formatDateTime(c.at) })}
          className={cn("rounded-full border px-2 py-0.5 text-[11px] font-medium", c.tone)}
        >
          {c.label}
        </span>
      ))}
    </div>
  );
}

export function ProspectStatusPill({ status }: { status: string }) {
  const t = useTranslations("admin.prospects.details.statuses");
  return (
    <Badge
      variant="outline"
      className={isStatus(status) ? STATUS_STYLES[status] : "border-gray-200 bg-gray-50 text-gray-700"}
    >
      {isStatus(status) ? t(status) : status}
    </Badge>
  );
}

export function ProspectDetails({
  prospect,
  sourceLabel,
  onStatusChange,
  onTestNurture,
}: {
  prospect: ProspectDetailsData;
  sourceLabel: (source: string) => string;
  onStatusChange: (id: string, status: string) => Promise<void> | void;
  onTestNurture: (prospect: ProspectDetailsData) => void;
}) {
  const t = useTranslations("admin.prospects");
  const td = useTranslations("admin.prospects.details");
  const tServices = useTranslations("proServices");
  const { data: nurtureStatus } = useGetNurtureStatus();
  const locale = useLocale();

  const queryClient = useQueryClient();
  const [newStatus, setNewStatus] = useState(prospect.status || "NEW");
  const [isUpdating, setIsUpdating] = useState(false);

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium" }).format(
      new Date(value),
    );

  const fullName = `${prospect.firstName ?? ""} ${prospect.lastName ?? ""}`.trim();
  const initials =
    `${prospect.firstName?.charAt(0) ?? ""}${prospect.lastName?.charAt(0) ?? ""}`.toUpperCase() ||
    "?";
  const phone = dialablePhone(prospect);
  const statusChanged = newStatus !== (prospect.status || "NEW");

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      message.success(td("copied"));
    } catch {
      message.error(td("copyFailed"));
    }
  };

  const handleSubmit = async () => {
    setIsUpdating(true);
    try {
      await onStatusChange(prospect.id, newStatus);
      // Le serveur consigne le changement dans l'historique des notes.
      queryClient.invalidateQueries({ queryKey: [GET_CRM_NOTES] });
    } finally {
      setIsUpdating(false);
    }
  };
  const statusLabel = (status: string) =>
    isStatus(status) ? td(`statuses.${status}`) : status;

  // `nurtureStartedAt` n'est qu'un départ prévu : il est rempli même quand les
  // relances sont désactivées sur le serveur (PROSPECT_NURTURE_ENABLED=false).
  // « Démarrées » seulement si le serveur envoie vraiment et que la date est passée.
  const nurtureRunning = nurtureStatus?.enabled === true;
  const nurtureDisabled = nurtureStatus?.enabled === false;
  const nurtureStartPassed =
    !!prospect.nurtureStartedAt && new Date(prospect.nurtureStartedAt).getTime() <= Date.now();
  const nurtureTimelineKey =
    nurtureRunning && nurtureStartPassed ? ("nurtureStarted" as const) : ("nurturePlanned" as const);

  // Chronologie : uniquement les dates connues, de la plus ancienne à la plus récente.
  const timeline = [
    { key: "created" as const, date: prospect.createdAt, icon: Sparkles },
    { key: nurtureTimelineKey, date: prospect.nurtureStartedAt, icon: Send },
    { key: "contacted" as const, date: prospect.contactedAt, icon: Phone },
    { key: "toContact" as const, date: prospect.toContactAt, icon: AlertTriangle },
    { key: "unsubscribed" as const, date: prospect.unsubscribedAt, icon: BellOff },
    { key: "converted" as const, date: prospect.convertedAt, icon: UserCheck },
  ]
    .filter((e): e is typeof e & { date: string } => !!e.date)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const hasNurture =
    !!prospect.nurtureStartedAt ||
    !!prospect.toContactAt ||
    !!prospect.unsubscribedAt ||
    (prospect.messages?.length ?? 0) > 0;

  const reasonLabel = TO_CONTACT_REASONS.find((r) => r === prospect.toContactReason)
    ? t(`reasons.${prospect.toContactReason as (typeof TO_CONTACT_REASONS)[number]}`)
    : (prospect.toContactReason ?? "");

  return (
    <div className="space-y-5">
      {/* En-tête : identité, statut, origine */}
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#53745D] text-lg font-semibold text-white">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-xl font-semibold text-slate-900">
              {fullName || prospect.email}
            </h2>
            <ProspectStatusPill status={prospect.status} />
          </div>
          {(prospect.businessName || prospect.city) && (
            <p className="mt-1 text-sm font-medium text-slate-700">
              {[prospect.businessName, prospect.city].filter(Boolean).join(" · ")}
            </p>
          )}
          <p className="mt-1 text-sm text-slate-500">
            {td("signedUpOn", { date: formatDateTime(prospect.createdAt) })}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{sourceLabel(prospect.source)}</Badge>
            {prospect.language && (
              <Badge variant="outline" className="uppercase">
                {prospect.language}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Alerte « à contacter » : c'est l'action attendue, elle passe devant */}
      {prospect.toContactAt && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {t("toContactSince", {
              date: formatDate(prospect.toContactAt),
              reason: reasonLabel,
            })}
          </p>
        </div>
      )}

      {/* Actions rapides */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Button variant="outline" asChild>
          <a href={`mailto:${prospect.email}`}>
            <Mail className="mr-2 h-4 w-4" />
            {td("actions.email")}
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={phone ? `tel:${phone}` : undefined} aria-disabled={!phone}>
            <Phone className="mr-2 h-4 w-4" />
            {td("actions.call")}
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={phone ? `sms:${phone}` : undefined} aria-disabled={!phone}>
            <MessageCircle className="mr-2 h-4 w-4" />
            {td("actions.sms")}
          </a>
        </Button>
        <Button variant="outline" onClick={() => onTestNurture(prospect)}>
          <FlaskConical className="mr-2 h-4 w-4" />
          {td("actions.testNurture")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Contact */}
        <Card title={td("contact")} icon={Phone}>
          <dl className="space-y-2.5 text-sm">
            {[
              { label: td("email"), value: prospect.email, display: prospect.email },
              { label: td("phone"), value: phone, display: formatPhone(phone) },
            ].map((row) =>
              row.value ? (
                <div key={row.label} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-500">{row.label}</dt>
                    <dd className="truncate font-medium text-slate-900">{row.display}</dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(row.value)}
                    className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    aria-label={td("copy", { field: row.label })}
                    title={td("copy", { field: row.label })}
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              ) : null,
            )}
          </dl>
        </Card>

        {/* Origine marketing */}
        <Card title={td("origin")} icon={Megaphone}>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-xs text-slate-500">{td("source")}</dt>
              <dd className="font-medium text-slate-900">{sourceLabel(prospect.source)}</dd>
            </div>
            {[
              { label: td("campaign"), value: prospect.utmCampaign },
              { label: td("adset"), value: prospect.adsetName },
              { label: td("ad"), value: prospect.utmContent },
            ]
              .filter((row) => !!row.value)
              .map((row) => (
                <div key={row.label}>
                  <dt className="text-xs text-slate-500">{row.label}</dt>
                  <dd className="break-words font-mono text-xs text-slate-800">{row.value}</dd>
                </div>
              ))}
          </dl>
        </Card>
      </div>

      {/* Services d'intérêt */}
      <Card title={td("services")} icon={Sparkles}>
        {prospect.services.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {prospect.services.map((service) => (
              <Badge key={service} variant="secondary" className="font-medium">
                {getSalonTypeText(service, tServices)}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">{td("noServices")}</p>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Relances automatiques */}
        <Card title={t("nurtureTitle")} icon={Send}>
          {nurtureDisabled && (
            <p className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
              <BellOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {td("nurtureDisabled")}
            </p>
          )}
          {nurtureRunning && nurtureStatus?.testMode && (
            <p className="mb-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-900">
              <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {td("nurtureTestMode")}
            </p>
          )}
          {prospect.unsubscribedAt && (
            <p className="mb-2 flex items-center gap-1.5 text-sm text-slate-600">
              <BellOff className="h-3.5 w-3.5" />
              {t("unsubscribedOn", { date: formatDate(prospect.unsubscribedAt) })}
            </p>
          )}
          {prospect.messages && prospect.messages.length > 0 ? (
            <ol className="space-y-2">
              {prospect.messages.map((m) => {
                const known = MESSAGE_STATUSES.find((st) => st === m.status);
                return (
                  <li key={m.step} className="flex items-start gap-2.5 text-sm">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        known ? MESSAGE_DOT[known] : "bg-slate-300",
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-slate-900">
                        <span className="font-mono font-semibold">{m.step}</span>
                        {" · "}
                        {known ? t(`messageStatus.${known}`) : m.status}
                        {m.channels.length > 0 && (
                          <span className="text-slate-500"> ({m.channels.join(" + ")})</span>
                        )}
                      </p>
                      {m.sentAt && (
                        <p className="text-xs text-slate-500">{formatDateTime(m.sentAt)}</p>
                      )}
                      <EmailTracking message={m} formatDateTime={formatDateTime} />
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">
              {prospect.nurtureStartedAt && (!nurtureRunning || !nurtureStartPassed)
                ? td("nurturePlannedOn", { date: formatDateTime(prospect.nurtureStartedAt) })
                : hasNurture
                  ? t("noMessage")
                  : td("nurtureNotStarted")}
            </p>
          )}
        </Card>

        {/* Chronologie */}
        <Card title={td("history")} icon={History}>
          <ol className="relative space-y-3 border-l border-slate-200 pl-4">
            {timeline.map((e) => (
              <li key={e.key} className="relative">
                <span className="absolute -left-[22px] top-0.5 flex h-3 w-3 items-center justify-center rounded-full border-2 border-white bg-[#53745D]" />
                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <e.icon className="h-3.5 w-3.5 text-slate-400" />
                  {td(`timeline.${e.key}`)}
                </p>
                <p className="text-xs text-slate-500">{formatDateTime(e.date)}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Suivi commercial */}
      <Card title={td("followUp")} icon={CalendarClock} className="bg-slate-50">
        <div className="space-y-4">
          <div>
            <Label className="mb-2 block">{td("status")}</Label>
            <div className="flex flex-wrap gap-2">
              {PROSPECT_STATUS_VALUES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setNewStatus(status)}
                  aria-pressed={newStatus === status}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    newStatus === status
                      ? cn(STATUS_STYLES[status], "ring-2 ring-[#53745D]/40")
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100",
                  )}
                >
                  {td(`statuses.${status}`)}
                </button>
              ))}
            </div>
          </div>
          {statusChanged && (
            <Button
              onClick={handleSubmit}
              disabled={isUpdating}
              className="w-full bg-[#53745D] hover:bg-[#3d5a46]"
            >
              {isUpdating ? td("saving") : td("saveStatus")}
            </Button>
          )}
          <div className="border-t border-slate-200 pt-4">
            <Label className="mb-2 block">{td("notesTitle")}</Label>
            <ProspectNotes prospectId={prospect.id} statusLabel={statusLabel} />
          </div>
        </div>
      </Card>

    </div>
  );
}
