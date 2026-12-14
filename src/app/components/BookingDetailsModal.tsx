"use client";

import React from "react";
import { BookingStatusBadge, PaymentStatusBadge } from "@/utils/statusUtils";
import { Badge } from "@/components/ui/badge";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import dayjs from "dayjs";
import { useLocale, useTranslations } from "next-intl";
import {
  Calendar,
  Clock,
  MapPin,
  User,
  Building2,
  CreditCard,
  MessageSquare,
  Hash,
} from "lucide-react";
import Image from "next/image";
import { formatShortReference } from "@/utils/bookingReference";

interface Booking {
  id: string;
  clientId?: string;
  salonId?: string;
  status: string;
  paymentStatus?: string;
  appointmentStartDateTime: string;
  appointmentEndDateTime: string;
  isHomeService: boolean;
  client?: {
    id?: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  salon?: {
    id?: string;
    name: string;
    address?: {
      street?: string;
      city?: string;
      postalCode?: string;
    };
  };
  bookedServices?: Array<{
    serviceName: string;
    serviceDescription?: string;
    price: number;
    discountPrice?: number;
    duration: number;
  }>;
  payment?: {
    total: number;
    subtotal: number;
    tax: number;
    depositAmount?: number;
    platformFee?: number;
    paymentStatus: string;
  };
  actualPaidAmount?: number;
  clientNotes?: string | null;
  referencePhoto?: {
    url: string;
    caption?: string | null;
    alt?: string | null;
  } | null;
  createdAt: string;
}

interface BookingDetailsModalProps {
  booking: Booking | null;
}

const formatCurrency = (amount: number, locale: string) => {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
};

export function BookingDetailsModal({
  booking,
}: BookingDetailsModalProps): React.JSX.Element | null {
  const t = useTranslations("booking");
  const locale = useLocale();
  if (!booking) return null;

  const formatDate = (value: string, template: string) =>
    dayjs(value).locale(dayjsLocale(locale)).format(template);
  const money = (amount: number) => formatCurrency(amount, locale);

  const hasClientRemarks =
    !!booking.clientNotes?.trim() || !!booking.referencePhoto?.url;
  const clientId = booking.clientId || booking.client?.id;
  const salonId = booking.salonId || booking.salon?.id;
  const shortReference = formatShortReference(booking.id);

  return (
    <div className="space-y-6">
      {/* Informations générales */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <User className="h-4 w-4 text-[#53745D]" />
            <h3 className="font-semibold text-gray-900">{t("details.client")}</h3>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-900">
              {booking.client?.firstName} {booking.client?.lastName}
            </p>
            <p className="text-sm text-gray-600">{booking.client?.email}</p>
          </div>
        </div>

        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="h-4 w-4 text-[#53745D]" />
            <h3 className="font-semibold text-gray-900">{t("details.salon")}</h3>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-900">
              {booking.salon?.name || t("details.notAvailable")}
            </p>
            {booking.salon?.address && (
              <p className="text-sm text-gray-600">
                {booking.salon.address.street && (
                  <span>{booking.salon.address.street}, </span>
                )}
                {booking.salon.address.city}
                {booking.salon.address.postalCode && (
                  <span> {booking.salon.address.postalCode}</span>
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Date et heure */}
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="h-4 w-4 text-[#53745D]" />
          <h3 className="font-semibold text-gray-900">{t("details.dateTime")}</h3>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <div>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(
                  booking.appointmentStartDateTime,
                  t("formats.fullDate"),
                )}
              </p>
              <p className="text-sm text-gray-600">
                {formatDate(booking.appointmentStartDateTime, "HH:mm")} -{" "}
                {formatDate(booking.appointmentEndDateTime, "HH:mm")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <Badge
              variant="outline"
              className={
                booking.isHomeService
                  ? "bg-[#F0F4F1] text-[#53745D]"
                  : "bg-blue-50 text-blue-700"
              }
            >
              {booking.isHomeService ? t("shared.atHome") : t("shared.atSalon")}
            </Badge>
          </div>
        </div>
      </div>

      {/* Services */}
      {booking.bookedServices && booking.bookedServices.length > 0 && (
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-3">{t("details.services")}</h3>
          <div className="space-y-3">
            {booking.bookedServices.map((service, index) => (
              <div
                key={index}
                className="flex justify-between items-start border-b pb-3 last:border-0 last:pb-0"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    {service.serviceName}
                  </p>
                  {service.serviceDescription && (
                    <p className="text-xs text-gray-600 mt-1">
                      {service.serviceDescription}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {t("details.duration", { minutes: service.duration })}
                  </p>
                </div>
                <div className="text-right ml-4">
                  {service.discountPrice ? (
                    <div>
                      <p className="text-sm font-semibold text-[#53745D]">
                        {money(service.discountPrice)}
                      </p>
                      <p className="text-xs text-gray-400 line-through">
                        {money(service.price)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-[#53745D]">
                      {money(service.price)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasClientRemarks && (
        <div className="rounded-lg border bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="h-4 w-4 text-[#53745D]" />
            <h3 className="font-semibold text-gray-900">
              {t("details.remarks")}
            </h3>
          </div>
          {booking.clientNotes?.trim() && (
            <p className="text-sm text-gray-700 whitespace-pre-wrap rounded-lg bg-[#F0F4F1]/80 border border-[#53745D]/15 px-3 py-2.5">
              {booking.clientNotes.trim()}
            </p>
          )}
          {booking.referencePhoto?.url && (
            <div
              className={
                booking.clientNotes?.trim() ? "mt-3 space-y-2" : "space-y-2"
              }
            >
              <p className="text-xs font-medium text-gray-500">
                {t("shared.referencePhoto")}
              </p>
              <Image
                src={booking.referencePhoto.url}
                alt={
                  booking.referencePhoto.alt ||
                  booking.referencePhoto.caption ||
                  t("shared.referencePhoto")
                }
                width={480}
                height={320}
                unoptimized
                className="w-full max-w-sm rounded-lg border border-slate-200 object-cover max-h-56"
              />
              {booking.referencePhoto.caption && (
                <p className="text-xs text-gray-500">
                  {booking.referencePhoto.caption}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Paiement */}
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <CreditCard className="h-4 w-4 text-[#53745D]" />
          <h3 className="font-semibold text-gray-900">{t("details.payment")}</h3>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">{t("details.status")}</span>
            {booking.paymentStatus ? (
              <PaymentStatusBadge status={booking.paymentStatus} t={t} />
            ) : (
              <span className="text-sm text-gray-500">{t("details.notAvailable")}</span>
            )}
          </div>
          {booking.payment && (
            <>
              {/* <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Sous-total</span>
                <span className="text-sm font-medium text-gray-900">
                  {formatCurrency(booking.payment.subtotal)}
                </span>
              </div> */}
              {/* {booking.payment.tax > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Taxes</span>
                  <span className="text-sm font-medium text-gray-900">
                    {formatCurrency(booking.payment.tax)}
                  </span>
                </div>
              )} */}
              {/* {booking.payment.depositAmount !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Frais de reservation payes
                  </span>
                  <span className="text-sm font-medium text-[#53745D]">
                    {formatCurrency(booking.payment.depositAmount)}
                  </span>
                </div>
              )} */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">
                  {t("details.remainingAtSalon")}
                </span>
                <span className="text-sm font-medium text-gray-900">
                  {money(booking.payment.subtotal)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t">
                <span className="text-sm font-semibold text-gray-900">
                  {t("details.displayedTotal")}
                </span>
                <span className="text-sm font-bold text-[#53745D]">
                  {money(booking.payment.subtotal + (booking.actualPaidAmount || 0))}
                </span>
              </div>
              {booking.actualPaidAmount !== undefined &&
                booking.actualPaidAmount !== null && (
                  <div className="flex justify-between items-center pt-2 border-t">
                    <span className="text-sm font-medium text-[#53745D]">
                      {t("details.amountPaid")}
                    </span>
                    <span className="text-sm font-bold text-[#53745D]">
                      {money(booking.actualPaidAmount)}
                    </span>
                  </div>
                )}
            </>
          )}
        </div>
      </div>

      {/* Statut de la réservation */}
      <div className="rounded-lg border bg-white p-4 shadow-sm">
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold text-gray-900">
            {t("details.bookingStatus")}
          </span>
          <BookingStatusBadge status={booking.status} t={t} />
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {t("details.createdAt", {
            date: formatDate(booking.createdAt, t("formats.longDate")),
            time: formatDate(booking.createdAt, "HH:mm"),
          })}
        </p>
      </div>

      {/* Identifiants — en bas, pour recherche / support */}
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Hash className="h-4 w-4 text-[#53745D]" />
          <h3 className="font-semibold text-gray-900">{t("details.identifiers")}</h3>
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-gray-500 mb-1">{t("details.shortReference")}</p>
            <p className="font-mono text-sm font-semibold text-[#53745D]">
              {shortReference || t("details.notAvailable")}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-500 mb-1">{t("details.bookingId")}</p>
              <p className="font-mono text-xs text-gray-700 break-all">
                {booking.id}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">{t("details.clientId")}</p>
              <p className="font-mono text-xs text-gray-700 break-all">
                {clientId || t("details.notAvailable")}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">{t("details.salonId")}</p>
              <p className="font-mono text-xs text-gray-700 break-all">
                {salonId || t("details.notAvailable")}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
