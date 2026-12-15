/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { BookingDetailsModal } from "@/app/components/BookingDetailsModal";
import { GenericModal } from "@/app/components/GenericModal";
import { useGetBookings } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import { formatShortReference } from "@/utils/bookingReference";
import { BookingStatusBadge, PaymentStatusBadge } from "@/utils/statusUtils";
import dayjs from "dayjs";
import { CalendarCheck, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  ["DRAFT", "draft"],
  ["PENDING", "pending"],
  ["CONFIRMED", "confirmed"],
  ["IN_PROGRESS", "inProgress"],
  ["COMPLETED", "completed"],
  ["CANCELLED_BY_CLIENT", "cancelledByClient"],
  ["CANCELLED_BY_PROVIDER", "cancelledByProvider"],
] as const;

/** Montants API en centimes → affichage CAD. */
function formatCadFromCents(cents: number | null | undefined, locale: string) {
  if (cents === undefined || cents === null) return "—";
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Réservations d'un salon, dans la page détail admin : liste paginée
 * (GET /bookings?salonId=…, plus récentes d'abord) et détail dans une modale,
 * sans quitter la fiche du salon.
 */
export function SalonBookingsSection({ salonId }: { salonId: string }) {
  const t = useTranslations("proSalon");
  const tl = useTranslations("proBookings");
  const tb = useTranslations("booking");
  const locale = useLocale();

  const [status, setStatus] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<any | null>(null);

  const { data, isLoading, isFetching } = useGetBookings({
    salonId,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    ...(status !== "all" ? { status } : {}),
  });

  const bookings: any[] = data?.data ?? [];
  const total: number = data?.pagination?.total ?? bookings.length;
  const hasMore: boolean = data?.pagination?.hasMore ?? false;
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const to = page * PAGE_SIZE + bookings.length;

  const formatDate = (value: string, template: string) =>
    dayjs(value).locale(dayjsLocale(locale)).format(template);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F4F1] text-[#53745D]">
            <CalendarCheck className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-semibold text-slate-900">
            {t("salonDetail.bookings.title")}
          </h3>
          {data?.pagination && (
            <span className="rounded-full bg-[#F0F4F1] px-2 py-0.5 text-xs font-semibold text-[#53745D]">
              {total}
            </span>
          )}
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            setPage(0);
          }}
        >
          <SelectTrigger className="h-8 w-[200px] text-xs">
            <SelectValue placeholder={tl("shared.filterByStatus")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tl("list.filter.all")}</SelectItem>
            {STATUS_FILTERS.map(([value, key]) => (
              <SelectItem key={value} value={value}>
                {tl(`list.filter.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {t("salonDetail.bookings.empty")}
        </p>
      ) : (
        <ul
          className={`divide-y divide-slate-100 ${isFetching ? "opacity-60" : ""}`}
        >
          {bookings.map((booking) => {
            const services: string = (booking.bookedServices ?? [])
              .map((s: any) => s.serviceName)
              .filter(Boolean)
              .join(", ");
            return (
              <li key={booking.id}>
                <button
                  type="button"
                  onClick={() => setSelected(booking)}
                  className="flex w-full items-center gap-4 rounded-lg px-2 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="w-24 shrink-0 text-sm tabular-nums">
                    <div className="font-medium text-slate-900">
                      {formatDate(
                        booking.appointmentStartDateTime,
                        tl("formats.shortDate"),
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {formatDate(booking.appointmentStartDateTime, "HH:mm")}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#53745D]">
                        {formatShortReference(booking.id)}
                      </span>
                      <span className="truncate text-sm font-medium text-slate-900">
                        {booking.client
                          ? `${booking.client.firstName ?? ""} ${booking.client.lastName ?? ""}`.trim()
                          : tl("shared.notAvailable")}
                      </span>
                    </div>
                    {services && (
                      <p className="truncate text-xs text-slate-500">
                        {services}
                      </p>
                    )}
                  </div>
                  <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                    <BookingStatusBadge status={booking.status} t={tb} />
                    {booking.paymentStatus && (
                      <PaymentStatusBadge
                        status={booking.paymentStatus}
                        t={tb}
                      />
                    )}
                  </div>
                  <div className="w-24 shrink-0 text-right text-sm tabular-nums">
                    <div className="font-medium text-slate-900">
                      {formatCadFromCents(booking.payment?.total, locale)}
                    </div>
                    {booking.actualPaidAmount != null && (
                      <div className="text-xs text-slate-500">
                        {t("salonDetail.bookings.paidOnline", {
                          amount: formatCadFromCents(
                            booking.actualPaidAmount,
                            locale,
                          ),
                        })}
                      </div>
                    )}
                  </div>
                  <Eye className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {total > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-xs text-slate-500">
            {t("salonDetail.bookings.range", { from, to, total })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0 || isFetching}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              aria-label={t("salonDetail.bookings.previous")}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasMore || isFetching}
              onClick={() => setPage((p) => p + 1)}
              aria-label={t("salonDetail.bookings.next")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <GenericModal
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        title={tl("list.modal.title")}
        description={tl("list.modal.description")}
        size="2xl"
      >
        <BookingDetailsModal booking={selected} />
      </GenericModal>
    </section>
  );
}
