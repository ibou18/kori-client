"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OWNER } from "@/shared/constantes";
import { useQueryClient } from "@tanstack/react-query";
import { dayjsLocale } from "@/i18n/format";
import dayjs from "dayjs";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  Check,
  Clock,
  CreditCard,
  ExternalLink,
  IdCard,
  Landmark,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import {
  STRIPE_CONNECT_KEY,
  type StripeConnectOverview,
  type StripeConnectStatus,
  useMyStripeAccount,
  useOpenStripeDashboard,
  useStartStripeOnboarding,
} from "./useStripeConnect";

type EncaissementTranslator = ReturnType<typeof useTranslations<"proBookings.encaissement">>;

/**
 * Espace pro — Encaissement en ligne (Stripe Connect).
 *
 * Le propriétaire crée et complète son compte de paiement sans quitter le web :
 * le formulaire est hébergé par Stripe, qui ramène ici avec `?stripe=retour`
 * (formulaire envoyé) ou `?stripe=expire` (lien expiré : on en rouvre un).
 */
export default function EncaissementPage() {
  return (
    <Suspense fallback={<CenteredSpinner />}>
      <EncaissementContent />
    </Suspense>
  );
}

function EncaissementContent() {
  const { data: session, status: sessionStatus } = useSession();
  const t = useTranslations("proBookings.encaissement");
  const params = useParams();
  const locale = (params.locale as string) || "fr";
  const role = (session?.user as { role?: string } | undefined)?.role;

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const stripeParam = searchParams.get("stripe");
  const returnedFromStripe = stripeParam === "retour";

  const isOwner = role === OWNER;
  const { data: account, isLoading, isError, refetch, isFetching } = useMyStripeAccount({
    pollWhilePending: returnedFromStripe,
    enabled: isOwner,
  });
  const onboarding = useStartStripeOnboarding(locale);
  const dashboard = useOpenStripeDashboard();

  // Lien Stripe expiré (ou page rechargée) : on en génère un nouveau aussitôt.
  const relaunched = useRef(false);
  useEffect(() => {
    if (stripeParam === "expire" && isOwner && !relaunched.current) {
      relaunched.current = true;
      onboarding.mutate();
    }
  }, [stripeParam, isOwner, onboarding]);

  // Retour du formulaire : relire l'état tout de suite.
  useEffect(() => {
    if (returnedFromStripe) {
      queryClient.invalidateQueries({ queryKey: [STRIPE_CONNECT_KEY] });
    }
  }, [returnedFromStripe, queryClient]);

  if (sessionStatus === "loading") return <CenteredSpinner />;

  if (!isOwner) {
    return (
      <PageWrapper title={t("title")}>
        <p className="text-sm text-muted-foreground">{t("ownerOnly")}</p>
      </PageWrapper>
    );
  }

  if (stripeParam === "expire") {
    return (
      <CenteredSpinner label={t("reopening")}>
        {onboarding.isError && (
          <Button variant="outline" className="mt-4" onClick={() => onboarding.mutate()}>
            {t("retry")}
          </Button>
        )}
      </CenteredSpinner>
    );
  }

  const dismissReturn = () => router.replace(pathname);

  return (
    <PageWrapper
      title={t("title")}
      description={t("description")}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : isError || !account ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">
            <p className="font-semibold">{t("loadError")}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-2 size-4" />
              {t("retry")}
            </Button>
          </div>
        ) : (
          <>
            {returnedFromStripe && (
              <ReturnNotice status={account.status} onDismiss={dismissReturn} />
            )}

            <StatusCard
              account={account}
              onStart={() => onboarding.mutate()}
              starting={onboarding.isPending}
              onOpenDashboard={() => dashboard.mutate()}
              openingDashboard={dashboard.isPending}
              onRefresh={() => refetch()}
              refreshing={isFetching}
            />

            <Progress status={account.status} />

            {account.status === "ACTIVE" ? (
              <Unlocked account={account} locale={locale} />
            ) : (
              <WhatYouNeed />
            )}

            <Faq />
          </>
        )}
      </div>
    </PageWrapper>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Carte principale : un message et une action selon l'état du compte
// ─────────────────────────────────────────────────────────────────────────────

function statusCopy(
  status: StripeConnectStatus,
  t: EncaissementTranslator,
): { tone: "neutral" | "amber" | "blue" | "green"; title: string; text: string; cta?: string } {
  switch (status) {
    case "NOT_STARTED":
      return {
        tone: "neutral",
        title: t("status.notStarted.title"),
        text: t("status.notStarted.text"),
        cta: t("status.notStarted.cta"),
      };
    case "INCOMPLETE":
      return {
        tone: "amber",
        title: t("status.incomplete.title"),
        text: t("status.incomplete.text"),
        cta: t("status.incomplete.cta"),
      };
    case "ACTION_REQUIRED":
      return {
        tone: "amber",
        title: t("status.actionRequired.title"),
        text: t("status.actionRequired.text"),
        cta: t("status.actionRequired.cta"),
      };
    case "IN_REVIEW":
      return { tone: "blue", title: t("status.inReview.title"), text: t("status.inReview.text") };
    case "ACTIVE":
      return { tone: "green", title: t("status.active.title"), text: t("status.active.text") };
  }
}

const TONES = {
  neutral: { card: "border-[#34503F]/20 bg-[#F0F4F1]", icon: "bg-[#34503F] text-white" },
  amber: { card: "border-amber-200 bg-amber-50", icon: "bg-amber-500 text-white" },
  blue: { card: "border-sky-200 bg-sky-50", icon: "bg-sky-600 text-white" },
  green: { card: "border-emerald-200 bg-emerald-50", icon: "bg-emerald-600 text-white" },
};

const STATUS_ICON: Record<StripeConnectStatus, typeof CreditCard> = {
  NOT_STARTED: CreditCard,
  INCOMPLETE: ArrowRight,
  ACTION_REQUIRED: AlertTriangle,
  IN_REVIEW: Clock,
  ACTIVE: BadgeCheck,
};

function StatusCard({
  account,
  onStart,
  starting,
  onOpenDashboard,
  openingDashboard,
  onRefresh,
  refreshing,
}: {
  account: StripeConnectOverview;
  onStart: () => void;
  starting: boolean;
  onOpenDashboard: () => void;
  openingDashboard: boolean;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const t = useTranslations("proBookings.encaissement");
  const locale = useLocale();
  const copy = statusCopy(account.status, t);
  const tone = TONES[copy.tone];
  const Icon = STATUS_ICON[account.status];
  const canOpenDashboard = account.detailsSubmitted;

  return (
    <section className={cn("rounded-2xl border p-6", tone.card)}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", tone.icon)}>
          <Icon className="size-6" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="text-xl font-semibold text-slate-900">{copy.title}</h2>
          <p className="text-sm leading-relaxed text-slate-700">{copy.text}</p>

          {account.status === "ACTION_REQUIRED" && (
            <p className="text-sm font-medium text-amber-900">
              {t("requirements", { count: Math.max(1, account.requirementsCount) })}
              {account.currentDeadline &&
                t("deadline", {
                  date: dayjs(account.currentDeadline)
                    .locale(dayjsLocale(locale))
                    .format(t("deadlineFormat")),
                })}
            </p>
          )}

          {account.hasAccount && (
            <div className="mt-1 flex flex-wrap gap-2">
              <Capability
                ok={account.chargesEnabled}
                label={account.chargesEnabled ? t("capabilities.chargesOn") : t("capabilities.chargesPending")}
              />
              <Capability
                ok={account.payoutsEnabled}
                label={account.payoutsEnabled ? t("capabilities.payoutsOn") : t("capabilities.payoutsPending")}
              />
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {copy.cta && (
              <Button
                size="lg"
                onClick={onStart}
                disabled={starting}
                className="bg-[#34503F] text-white hover:bg-[#2a4133]"
              >
                {starting ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ArrowRight className="mr-2 size-4" />
                )}
                {starting ? t("openingStripe") : copy.cta}
              </Button>
            )}
            {canOpenDashboard && (
              <Button
                size="lg"
                variant={copy.cta ? "outline" : "default"}
                onClick={onOpenDashboard}
                disabled={openingDashboard}
                className={cn(!copy.cta && "bg-[#34503F] text-white hover:bg-[#2a4133]")}
              >
                {openingDashboard ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ExternalLink className="mr-2 size-4" />
                )}
                {t("stripeDashboard")}
              </Button>
            )}
            {account.status === "IN_REVIEW" && (
              <Button size="lg" variant="ghost" onClick={onRefresh} disabled={refreshing}>
                <RefreshCw className={cn("mr-2 size-4", refreshing && "animate-spin")} />
                {t("refresh")}
              </Button>
            )}
          </div>

          {account.status === "NOT_STARTED" && (
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <LockKeyhole className="size-3.5 shrink-0" />
              {t("redirectNotice")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Capability({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        ok ? "border-emerald-200 bg-white text-emerald-800" : "border-slate-200 bg-white text-slate-600",
      )}
    >
      {ok ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
      {label}
    </span>
  );
}

function ReturnNotice({ status, onDismiss }: { status: StripeConnectStatus; onDismiss: () => void }) {
  const t = useTranslations("proBookings.encaissement.returnNotice");
  const done = status === "ACTIVE";
  const pending = status === "IN_REVIEW" || status === "INCOMPLETE";
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border bg-white p-4 text-sm shadow-sm">
      <div className="flex items-start gap-3">
        {pending ? (
          <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-slate-500" />
        ) : (
          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
        )}
        <p className="text-slate-700">
          {done
            ? t("done")
            : pending
              ? t("pending")
              : t("other")}
        </p>
      </div>
      <button onClick={onDismiss} className="text-xs text-slate-500 underline-offset-2 hover:underline">
        {t("close")}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Étapes
// ─────────────────────────────────────────────────────────────────────────────

/** Textes : `proBookings.encaissement.steps.<clé>.{title,text}`. */
const STEPS = ["info", "review", "active"] as const;

function currentStep(status: StripeConnectStatus): number {
  switch (status) {
    case "NOT_STARTED":
    case "INCOMPLETE":
      return 0;
    case "ACTION_REQUIRED":
    case "IN_REVIEW":
      return 1;
    case "ACTIVE":
      return 3;
  }
}

function Progress({ status }: { status: StripeConnectStatus }) {
  const t = useTranslations("proBookings.encaissement.steps");
  const current = currentStep(status);
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {STEPS.map((stepKey, index) => {
        const step = { title: t(`${stepKey}.title`), text: t(`${stepKey}.text`) };
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={stepKey}
            className={cn(
              "flex gap-3 rounded-xl border p-4",
              active ? "border-[#34503F]/40 bg-white shadow-sm" : "border-slate-200 bg-white/60",
            )}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                done && "bg-emerald-600 text-white",
                active && "bg-[#34503F] text-white",
                !done && !active && "bg-slate-100 text-slate-500",
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <div className="min-w-0">
              <p className={cn("text-sm font-semibold", !done && !active && "text-slate-500")}>{step.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{step.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Contenu secondaire
// ─────────────────────────────────────────────────────────────────────────────

function WhatYouNeed() {
  const t = useTranslations("proBookings.encaissement.whatYouNeed");
  const items = [
    { icon: IdCard, title: t("idTitle"), text: t("idText") },
    { icon: Landmark, title: t("bankTitle"), text: t("bankText") },
    { icon: Banknote, title: t("addressTitle"), text: t("addressText") },
  ];
  return (
    <section className="rounded-2xl border bg-white p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{t("title")}</h3>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" />
          {t("duration")}
        </span>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F0F4F1] text-[#34503F]">
              <Icon className="size-4" />
            </div>
            <div>
              <p className="text-sm font-medium">{title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        {t("resume")}
      </p>
    </section>
  );
}

function Unlocked({ account, locale }: { account: StripeConnectOverview; locale: string }) {
  const t = useTranslations("proBookings.encaissement.unlocked");
  return (
    <section className="grid gap-3 sm:grid-cols-2">
      <Link
        href={`/${locale}/admin/salons/${account.salonId}`}
        className="group flex gap-3 rounded-2xl border bg-white p-5 transition hover:border-[#34503F]/40"
      >
        <CalendarCheck className="mt-0.5 size-5 shrink-0 text-[#34503F]" />
        <div>
          <p className="text-sm font-semibold">
            {account.depositEnabled ? t("depositsOn") : t("depositsOff")}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {account.depositEnabled
              ? t("depositsOnText")
              : t("depositsOffText")}
          </p>
        </div>
      </Link>
      <Link
        href={`/${locale}/admin/ma-boutique`}
        className="group flex gap-3 rounded-2xl border bg-white p-5 transition hover:border-[#34503F]/40"
      >
        <ShoppingBag className="mt-0.5 size-5 shrink-0 text-[#34503F]" />
        <div>
          <p className="text-sm font-semibold">{t("shopTitle")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {t("shopText")}
          </p>
        </div>
      </Link>
    </section>
  );
}

function Faq() {
  const t = useTranslations("proBookings.encaissement.faq");
  return (
    <section className="rounded-2xl border bg-white px-6 py-2">
      <Accordion type="single" collapsible>
        <AccordionItem value="stripe">
          <AccordionTrigger className="text-sm">{t("whyStripeQ")}</AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">{t("whyStripeA")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="virements">
          <AccordionTrigger className="text-sm">{t("payoutsQ")}</AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">{t("payoutsA")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="banque">
          <AccordionTrigger className="text-sm">{t("bankQ")}</AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">{t("bankA")}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="sans">
          <AccordionTrigger className="text-sm">{t("withoutQ")}</AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">{t("withoutA")}</AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}

function CenteredSpinner({ label, children }: { label?: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <Loader2 className="size-6 animate-spin" />
      {label && <p>{label}</p>}
      {children}
    </div>
  );
}
