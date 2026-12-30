"use client";

import { useGetCheckoutSession } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useSalonPublic } from "../shop/useSalonPublic";
import { SalonThemeProvider } from "../theme/SalonThemeProvider";
import { BookingProductsRecap } from "./BookingProductsRecap";

type CheckoutSessionPayload = {
  success?: boolean;
  data?: { status?: string; metadata?: { bookingId?: string } | null };
};

function getPaymentStatus(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const p = payload as CheckoutSessionPayload;
  return p.data?.status;
}

function BookingSuccessActions({
  locale,
  salonId,
}: {
  locale: string;
  salonId: string;
}) {
  const t = useTranslations("booking");
  return (
    <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
      <Button asChild className="rounded-full bg-site-accent text-site-on-accent hover:bg-site-accent hover:opacity-90">
        <Link href={`/${locale}/salon/${salonId}`}>{t("shared.backToSalon")}</Link>
      </Button>
      <Button asChild variant="outline" className="rounded-full border-site-border-strong bg-site-bg text-site-fg hover:bg-site-surface hover:text-site-fg">
        <Link href={`/${locale}#telecharger`}>{t("success.downloadApp")}</Link>
      </Button>
    </div>
  );
}

export default function SalonBookingSuccessPage() {
  const t = useTranslations("booking");
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = (params.locale as string) || "fr";
  const salonId = params.id as string;
  const sessionId = searchParams.get("session_id");
  const { theme } = useSalonPublic(salonId);

  const { data: sessionPayload, isPending, isError } = useGetCheckoutSession(
    sessionId ?? ""
  );

  const paymentStatus = sessionPayload
    ? getPaymentStatus(sessionPayload)
    : undefined;

  const payloadSuccess =
    sessionPayload &&
    typeof sessionPayload === "object" &&
    "success" in sessionPayload
      ? (sessionPayload as CheckoutSessionPayload).success
      : undefined;

  return (
    <SalonThemeProvider
      theme={theme}
      className="-mx-4 -mb-12 -mt-4 flex min-h-screen items-center justify-center px-4 lg:-mx-8"
    >
      <div className="max-w-md w-full text-center space-y-6">
        {!sessionId && (
          <>
            <div className="flex justify-center">
              <AlertCircle
                className="h-16 w-16 text-site-warning"
                aria-hidden
              />
            </div>
            <h1 className="text-2xl font-bold text-site-fg">
              {t("success.missing.title")}
            </h1>
            <p className="text-site-fg-2">
              {t("success.missing.body")}
            </p>
            <BookingSuccessActions locale={locale} salonId={salonId} />
          </>
        )}

        {sessionId && isPending && (
          <>
            <div className="flex justify-center">
              <Loader2
                className="h-16 w-16 text-site-accent animate-spin"
                aria-hidden
              />
            </div>
            <h1 className="text-2xl font-bold text-site-fg">
              {t("success.checking.title")}
            </h1>
            <p className="text-site-fg-2">
              {t("success.checking.body")}
            </p>
          </>
        )}

        {sessionId && !isPending && isError && (
          <>
            <div className="flex justify-center">
              <XCircle className="h-16 w-16 text-site-danger" aria-hidden />
            </div>
            <h1 className="text-2xl font-bold text-site-fg">
              {t("success.readError.title")}
            </h1>
            <p className="text-site-fg-2">
              {t("success.readError.body")}
            </p>
            <p className="text-xs text-site-muted break-all">
              {t("success.reference", { id: sessionId })}
            </p>
            <BookingSuccessActions locale={locale} salonId={salonId} />
          </>
        )}

        {sessionId &&
          !isPending &&
          !isError &&
          payloadSuccess === false && (
            <>
              <div className="flex justify-center">
                <XCircle className="h-16 w-16 text-site-danger" aria-hidden />
              </div>
              <h1 className="text-2xl font-bold text-site-fg">
                {t("success.incompleteResponse.title")}
              </h1>
              <p className="text-site-fg-2">
                {t("success.incompleteResponse.body")}
              </p>
              <BookingSuccessActions locale={locale} salonId={salonId} />
            </>
          )}

        {sessionId &&
          !isPending &&
          !isError &&
          payloadSuccess !== false &&
          (paymentStatus === "paid" ||
            paymentStatus === "no_payment_required") && (
            <>
              <div className="flex justify-center">
                <CheckCircle
                  className="h-16 w-16 text-site-success"
                  aria-hidden
                />
              </div>
              <h1 className="text-2xl font-bold text-site-fg">
                {t("success.paid.title")}
              </h1>
              <p className="text-site-fg-2">
                {t("success.paid.body")}
              </p>
              <BookingProductsRecap
                salonId={salonId}
                bookingId={(sessionPayload as CheckoutSessionPayload)?.data?.metadata?.bookingId}
              />
              <p className="text-xs text-site-muted break-all">
                {t("success.reference", { id: sessionId })}
              </p>
              <BookingSuccessActions locale={locale} salonId={salonId} />
            </>
          )}

        {sessionId &&
          !isPending &&
          !isError &&
          payloadSuccess !== false &&
          paymentStatus === "unpaid" && (
            <>
              <div className="flex justify-center">
                <AlertCircle
                  className="h-16 w-16 text-site-warning"
                  aria-hidden
                />
              </div>
              <h1 className="text-2xl font-bold text-site-fg">
                {t("success.unpaid.title")}
              </h1>
              <p className="text-site-fg-2">
                {t("success.unpaid.body")}
              </p>
              <p className="text-xs text-site-muted break-all">
                {t("success.reference", { id: sessionId })}
              </p>
              <BookingSuccessActions locale={locale} salonId={salonId} />
            </>
          )}

        {sessionId &&
          !isPending &&
          !isError &&
          payloadSuccess !== false &&
          paymentStatus !== undefined &&
          paymentStatus !== "unpaid" &&
          paymentStatus !== "paid" &&
          paymentStatus !== "no_payment_required" && (
            <>
              <div className="flex justify-center">
                <AlertCircle
                  className="h-16 w-16 text-site-warning"
                  aria-hidden
                />
              </div>
              <h1 className="text-2xl font-bold text-site-fg">
                {t("success.unexpected.title")}
              </h1>
              <p className="text-site-fg-2">
                {t("success.unexpected.body", { status: paymentStatus })}
              </p>
              <p className="text-xs text-site-muted break-all">
                {t("success.reference", { id: sessionId })}
              </p>
              <BookingSuccessActions locale={locale} salonId={salonId} />
            </>
          )}

        {sessionId &&
          !isPending &&
          !isError &&
          payloadSuccess !== false &&
          paymentStatus === undefined && (
            <>
              <div className="flex justify-center">
                <AlertCircle
                  className="h-16 w-16 text-site-warning"
                  aria-hidden
                />
              </div>
              <h1 className="text-2xl font-bold text-site-fg">
                {t("success.noStatus.title")}
              </h1>
              <p className="text-site-fg-2">
                {t("success.noStatus.body")}
              </p>
              <BookingSuccessActions locale={locale} salonId={salonId} />
            </>
          )}
      </div>
    </SalonThemeProvider>
  );
}
