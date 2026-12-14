"use client";

import { createProductOrderApi, createProductOrderCheckoutApi, getProductApi } from "@/app/data/services";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Lock, Store } from "lucide-react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ClientQuickAuthPanel } from "../components/web-booking/ClientQuickAuthPanel";
import { WebBookingCta, WebBookingStepActions } from "../components/web-booking/WebBookingStepActions";
import { formatCents, productErrorMessages, productMeta, readApiError, type PublicProductDetail } from "../shop";
import { ShopPageCard, ShopPageHeader } from "../shop/ShopPageHeader";
import { useSalonPublic } from "../shop/useSalonPublic";
import { formatSalonAddress } from "../types";
import { SalonThemeProvider } from "../theme/SalonThemeProvider";

/**
 * Commande en retrait au salon sans rendez-vous : récapitulatif, connexion si besoin,
 * note facultative, puis paiement intégral sur Stripe Checkout (le salon reçoit le
 * prix moins la commission korí, le client paie le prix affiché).
 */
export default function ProductOrderPage() {
  const params = useParams();
  const search = useSearchParams();
  const salonId = params.id as string;
  const locale = (params.locale as string) || "fr";
  const productId = search.get("produit") ?? "";
  const requestedQty = Math.max(1, Math.min(20, Number(search.get("qte")) || 1));
  const productHref = `/${locale}/salon/${salonId}/produit/${productId}`;
  const t = useTranslations("shop");

  const { status } = useSession();
  const authenticated = status === "authenticated";
  const { salon, theme } = useSalonPublic(salonId);
  const [notes, setNotes] = useState("");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      try {
        const res = (await getProductApi(productId)) as { data?: PublicProductDetail } | null;
        return res?.data ?? null;
      } catch {
        return null;
      }
    },
    enabled: !!productId,
  });

  const qty = product?.stockQuantity != null ? Math.min(requestedQty, product.stockQuantity) : requestedQty;
  const totalCents = (product?.priceCents ?? 0) * qty;
  const summary = product ? { label: `${product.name} × ${qty}`, price: formatCents(totalCents, locale) } : null;
  const salonName = salon?.name ?? product?.salon.name ?? "";

  const pay = async () => {
    if (!product) return;
    setError(null);
    setPaying(true);
    try {
      const orderRes = (await createProductOrderApi({
        salonId,
        items: [{ productId: product.id, quantity: qty }],
        ...(notes.trim() ? { clientNotes: notes.trim() } : {}),
      })) as { data?: { id?: string } } | null;
      const orderId = orderRes?.data?.id;
      if (!orderId) throw new Error("Commande non créée");

      const origin = window.location.origin;
      const checkoutRes = (await createProductOrderCheckoutApi(orderId, {
        successUrl: `${origin}/${locale}/salon/${salonId}/commande/confirmation?commande=${orderId}`,
        cancelUrl: `${origin}${productHref}`,
      })) as { data?: { sessionUrl?: string } } | null;
      const url = checkoutRes?.data?.sessionUrl;
      if (!url) throw new Error("Paiement indisponible");
      window.location.href = url;
    } catch (e) {
      setError(readApiError(e, productErrorMessages((code) => t(`errors.${code}`)), t("errors.fallback")).message);
      setPaying(false);
    }
  };

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div className="flex flex-1 items-center justify-center py-20">
        <Loader2 className="size-8 animate-spin" />
      </div>
    );
  } else if (!product || product.salon.id !== salonId || !product.inStock) {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-20 text-center">
        <p className="text-site-fg-2">{t("product.unavailable")}</p>
        <Link href={`/${locale}/salon/${salonId}#boutique`} className="font-semibold underline underline-offset-2">
          {t("product.backToShop")}
        </Link>
      </div>
    );
  } else if (!authenticated) {
    body = <ClientQuickAuthPanel onAuthenticated={() => undefined} summary={summary} />;
  } else {
    body = (
      <>
        <div className="flex flex-1 flex-col gap-[18px] px-5 pb-5 pt-5">
          <div className="flex items-center gap-3 rounded-2xl border border-site-border bg-site-surface-2 p-2.5">
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-site-media">
              {product.mainPhotoUrl && <Image src={product.mainPhotoUrl} alt="" fill sizes="64px" className="object-cover" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate font-semibold">{product.name}</p>
              {productMeta(product) && <p className="truncate text-[13px] text-site-muted">{productMeta(product)}</p>}
              <p className="text-[13px] text-site-fg-2">
                {t("order.quantityPrice", { quantity: qty, price: formatCents(product.priceCents, locale) })}
              </p>
            </div>
            <span className="shrink-0 pr-1.5 font-bold tabular-nums">{formatCents(totalCents, locale)}</span>
          </div>

          <div className="flex items-start gap-3 rounded-2xl bg-site-surface-2 px-4 py-3.5 text-sm">
            <Store className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="flex flex-col gap-0.5">
              <p className="font-semibold">{t("order.pickupTitle")}</p>
              <p className="text-site-fg-2">
                {formatSalonAddress(salon?.address)
                  ? t("order.pickupDescriptionWithAddress", { address: formatSalonAddress(salon?.address) })
                  : t("order.pickupDescription")}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="order-notes" className="text-sm font-medium">
              {t.rich("order.notesLabel", {
                muted: (chunks) => <span className="font-normal text-site-muted">{chunks}</span>,
              })}
            </label>
            <textarea
              id="order-notes"
              value={notes}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-site-border-strong bg-site-bg px-3.5 py-3 text-[15px] focus:border-site-accent focus:outline-none"
            />
          </div>

          <div className="flex items-baseline justify-between border-t border-site-border pt-3">
            <span className="text-base font-bold">{t("order.payNowLabel")}</span>
            <span className="text-lg font-bold tabular-nums">{formatCents(totalCents, locale)}</span>
          </div>
          <p className="-mt-3 text-[13px] text-site-muted">{t("order.taxNote")}</p>

          {error && <p className="rounded-xl border border-site-danger-border bg-site-danger-bg px-3 py-2 text-sm text-site-danger">{error}</p>}
        </div>

        <WebBookingStepActions>
          <WebBookingCta type="button" disabled={paying} onClick={pay}>
            {paying ? <Loader2 className="size-5 animate-spin" /> : t("order.pay", { total: formatCents(totalCents, locale) })}
          </WebBookingCta>
          <p className="flex items-center justify-center gap-1.5 text-xs text-site-muted">
            <Lock className="size-3.5" />
            {t("order.securePayment")}
          </p>
        </WebBookingStepActions>
      </>
    );
  }

  return (
    <SalonThemeProvider theme={theme} className="-mx-4 -mb-12 -mt-4 min-h-screen lg:-mx-8">
      <ShopPageCard>
        <ShopPageHeader
          salonName={salonName}
          title={authenticated || !product ? t("order.titleOrder") : t("order.titleDetails")}
          backHref={productHref}
        />
        {body}
      </ShopPageCard>
    </SalonThemeProvider>
  );
}
