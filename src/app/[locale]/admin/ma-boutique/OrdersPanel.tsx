"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { intlLocale } from "@/i18n/format";
import { CalendarDays, Loader2, PackageCheck, Store } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";
import type { AdminProductOrder, ProductOrderStatus } from "./types";
import { useAdminProductOrders, useOrderAction } from "./useShopAdmin";

const cad = (cents: number, locale: string) =>
  new Intl.NumberFormat(intlLocale(locale), { style: "currency", currency: "CAD" }).format(cents / 100);

const dateTime = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

/** Libellé : clé `proShop.orders.status.*`. */
const STATUS: Record<
  ProductOrderStatus,
  {
    key: "pendingPayment" | "paid" | "readyForPickup" | "pickedUp" | "cancelled" | "refunded";
    variant: "default" | "secondary" | "outline" | "success" | "warning" | "destructive";
  }
> = {
  PENDING_PAYMENT: { key: "pendingPayment", variant: "outline" },
  PAID: { key: "paid", variant: "warning" },
  READY_FOR_PICKUP: { key: "readyForPickup", variant: "default" },
  PICKED_UP: { key: "pickedUp", variant: "success" },
  CANCELLED: { key: "cancelled", variant: "outline" },
  REFUNDED: { key: "refunded", variant: "secondary" },
};

/** Libellé : clé `proShop.orders.filters.*`. */
const FILTERS: {
  key: string;
  label: "all" | "paid" | "readyForPickup" | "pickedUp" | "refunded";
  status?: ProductOrderStatus;
}[] = [
  { key: "all", label: "all" },
  { key: "PAID", label: "paid", status: "PAID" },
  { key: "READY_FOR_PICKUP", label: "readyForPickup", status: "READY_FOR_PICKUP" },
  { key: "PICKED_UP", label: "pickedUp", status: "PICKED_UP" },
  { key: "REFUNDED", label: "refunded", status: "REFUNDED" },
];

/** Commandes de produits du salon : à préparer, prêtes, remises ; annulation = remboursement intégral. */
export function OrdersPanel({ salonId }: { salonId: string }) {
  const t = useTranslations("proShop.orders");
  const locale = useLocale();
  const [filter, setFilter] = useState("all");
  const status = FILTERS.find((f) => f.key === filter)?.status;
  const { data: orders = [], isLoading } = useAdminProductOrders(salonId, status);
  const action = useOrderAction(salonId);
  const [cancelling, setCancelling] = useState<AdminProductOrder | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition-colors",
              filter === f.key ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
            )}
          >
            {t(`filters.${f.label}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : orders.length === 0 ? (
        <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => {
            const s = STATUS[order.status];
            const busy = action.isPending && action.variables?.id === order.id;
            const clientName = [order.client.firstName, order.client.lastName].filter(Boolean).join(" ") || t("clientFallback");
            const canReady = order.status === "PAID" && order.fulfillmentMode === "PICKUP";
            const canPickUp = order.status === "PAID" || order.status === "READY_FOR_PICKUP";
            return (
              <li key={order.id} className="flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <p className="font-semibold">{clientName}</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      {order.fulfillmentMode === "WITH_BOOKING" && order.booking ? (
                        <>
                          <CalendarDays className="size-4" />
                          {t("withBooking", { date: dateTime(order.booking.appointmentStartDateTime, locale) })}
                        </>
                      ) : (
                        <>
                          <Store className="size-4" />
                          {t("pickup", { date: order.paidAt ? dateTime(order.paidAt, locale) : "—" })}
                        </>
                      )}
                    </p>
                    {order.client.phone && <p className="text-sm text-muted-foreground">{order.client.phone}</p>}
                  </div>
                  <Badge variant={s.variant}>{t(`status.${s.key}`)}</Badge>
                </div>

                <ul className="flex flex-col gap-2">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 text-sm">
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                        {item.productImageUrl && (
                          <Image src={item.productImageUrl} alt="" fill sizes="40px" className="object-cover" />
                        )}
                      </div>
                      <span className="min-w-0 flex-1 truncate">
                        {item.productName} × {item.quantity}
                      </span>
                      <span className="tabular-nums">{cad(item.lineTotalCents, locale)}</span>
                    </li>
                  ))}
                </ul>

                {order.clientNotes && (
                  <p className="rounded-md bg-muted px-3 py-2 text-sm">
                    <span className="font-medium">{t("clientNote")}</span>
                    {order.clientNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                  <p className="text-sm text-muted-foreground">
                    {t.rich("summary", {
                      subtotal: cad(order.subtotalCents, locale),
                      commission: cad(order.commissionCents, locale),
                      amount: cad(order.salonAmountCents, locale),
                      strong: (chunks) => <span className="font-medium text-foreground">{chunks}</span>,
                    })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {canReady && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => action.mutate({ id: order.id, action: "ready" })}>
                        {t("actions.markReady")}
                      </Button>
                    )}
                    {canPickUp && (
                      <Button size="sm" disabled={busy} onClick={() => action.mutate({ id: order.id, action: "picked-up" })}>
                        {busy ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <PackageCheck className="mr-1.5 size-4" />}
                        {t("actions.pickedUp")}
                      </Button>
                    )}
                    {canPickUp && (
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setCancelling(order)}>
                        {t("actions.cancelRefund")}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!cancelling} onOpenChange={(o) => !o && setCancelling(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("cancelDialog.title")}</DialogTitle>
            <DialogDescription>
              {t("cancelDialog.description", { amount: cancelling ? cad(cancelling.subtotalCents, locale) : "" })}
              {cancelling?.fulfillmentMode === "WITH_BOOKING" && ` ${t("cancelDialog.bookingNotCancelled")}`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelling(null)}>
              {t("cancelDialog.keep")}
            </Button>
            <Button
              variant="destructive"
              disabled={action.isPending}
              onClick={() =>
                cancelling &&
                action.mutate({ id: cancelling.id, action: "cancel" }, { onSettled: () => setCancelling(null) })
              }
            >
              {action.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t("cancelDialog.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
