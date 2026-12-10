"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { useGetBooking } from "@/app/data/hooks";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStatusBadge, PaymentStatusBadge } from "@/utils/statusUtils";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import { useRouter } from "@/i18n/navigation";
import dayjs from "dayjs";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";

interface BookedService {
  serviceName: string;
  serviceDescription?: string;
  price: number;
  discountPrice?: number;
  duration: number;
  serviceImageUrl?: string;
}

interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatar?: string;
}

interface Salon {
  id: string;
  name: string;
  address?: {
    street?: string;
    city?: string;
    postalCode?: string;
    province?: string;
  };
  phone?: string;
  email?: string;
}

interface Payment {
  total: number;
  subtotal: number;
  tax: number;
  paymentStatus: string;
}

interface Booking {
  id: string;
  status: string;
  paymentStatus?: string | null;
  appointmentStartDateTime: string;
  appointmentEndDateTime: string;
  duration: number;
  isHomeService: boolean;
  clientId: string;
  salonId: string;
  serviceAddressId?: string | null;
  clientNotes?: string;
  salonNotes?: string | null;
  paymentIntentId?: string | null;
  stripeSessionId?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Client;
  salon?: Salon;
  bookedServices?: BookedService[];
  payment?: Payment;
  actualPaidAmount?: number;
}

const formatCurrencyFor = (amount: number, locale: string) => {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
  }).format(amount / 100);
};

export default function BookingDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useTranslations("proBookings");
  const tb = useTranslations("booking");
  const locale = useLocale();
  const formatCurrency = (amount: number) => formatCurrencyFor(amount, locale);
  const formatDate = (value: string, template: string) =>
    dayjs(value).locale(dayjsLocale(locale)).format(template);
  const params = useParams();
  const bookingId = params?.id as string;

  const { data: bookingData, isLoading, error } = useGetBooking(bookingId);

  // Normaliser les données
  const booking: Booking | null = bookingData?.data || bookingData || null;

  if (!session) {
    return (
      <PageWrapper title={t("detail.title")}>
        <p className="text-center mt-10">{t("shared.loginRequired")}</p>
      </PageWrapper>
    );
  }

  if (isLoading) {
    return (
      <PageWrapper title={t("detail.title")}>
        <div className="space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </PageWrapper>
    );
  }

  if (error || !booking) {
    return (
      <PageWrapper title={t("detail.title")}>
        <div className="text-center mt-10">
          <p className="text-red-600 mb-4">
            {error
              ? t("detail.loadError")
              : t("detail.notFound")}
          </p>
          <Button
            onClick={() => router.push("/admin/bookings")}
            variant="outline"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("detail.backToList")}
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const totalDuration =
    booking.bookedServices?.reduce(
      (sum, service) => sum + service.duration,
      0
    ) || booking.duration;

  return (
    <PageWrapper
      title={t("detail.pageTitle", { reference: booking.id.substring(0, 8) })}
      description={t("detail.title")}
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push("/admin/bookings")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("detail.back")}
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne principale */}
        <div className="lg:col-span-2 space-y-6">
          {/* Informations générales */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                {t("detail.general")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{t("shared.status")}</p>
                  <div className="mt-1">
                    <BookingStatusBadge status={booking.status} t={tb} />
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("detail.serviceType")}</p>
                  <Badge
                    variant="outline"
                    className={`mt-1 ${
                      booking.isHomeService
                        ? "bg-[#F0F4F1] text-[#53745D] border-[#53745D]"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                    }`}
                  >
                    {booking.isHomeService ? t("shared.atHome") : t("shared.atSalon")}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">{t("shared.date")}</p>
                    <p className="font-medium">
                      {formatDate(
                        booking.appointmentStartDateTime,
                        t("formats.fullDate")
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">{t("detail.time")}</p>
                    <p className="font-medium">
                      {formatDate(booking.appointmentStartDateTime, "HH:mm")}{" "}
                      - {formatDate(booking.appointmentEndDateTime, "HH:mm")}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {t("detail.duration", { minutes: totalDuration })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">{t("detail.location")}</p>
                    {booking.isHomeService ? (
                      <p className="font-medium">{t("detail.homeService")}</p>
                    ) : booking.salon?.address ? (
                      <div>
                        <p className="font-medium">{booking.salon.name}</p>
                        <p className="text-sm text-gray-600">
                          {booking.salon.address.street && (
                            <span>{booking.salon.address.street}, </span>
                          )}
                          {booking.salon.address.city}
                          {booking.salon.address.postalCode && (
                            <span> {booking.salon.address.postalCode}</span>
                          )}
                        </p>
                      </div>
                    ) : (
                      <p className="font-medium">
                        {booking.salon?.name || t("shared.notAvailable")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-500">{t("detail.bookingId")}</p>
                    <p className="font-mono text-sm font-medium break-all">
                      {booking.id}
                    </p>
                  </div>
                </div>
              </div>

              {booking.clientNotes && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-gray-500 mb-2">
                    {t("detail.clientNotes")}
                  </p>
                  <p className="text-sm bg-gray-50 p-3 rounded-lg">
                    {booking.clientNotes}
                  </p>
                </div>
              )}

              {booking.salonNotes && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-gray-500 mb-2">
                    {t("detail.salonNotes")}
                  </p>
                  <p className="text-sm bg-gray-50 p-3 rounded-lg">
                    {booking.salonNotes}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Services réservés */}
          {booking.bookedServices && booking.bookedServices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  {t("detail.bookedServices", {
                    count: booking.bookedServices.length,
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {booking.bookedServices.map((service, index) => (
                    <div
                      key={index}
                      className="flex gap-4 p-4 border rounded-lg hover:bg-gray-50"
                    >
                      {service.serviceImageUrl && (
                        <Image
                          src={service.serviceImageUrl}
                          alt={service.serviceName}
                          width={80}
                          height={80}
                          className="h-20 w-20 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">
                          {service.serviceName}
                        </h3>
                        {service.serviceDescription && (
                          <p className="text-sm text-gray-600 mt-1">
                            {service.serviceDescription}
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2">
                          <p className="text-xs text-gray-500">
                            {t("detail.duration", { minutes: service.duration })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {service.discountPrice ? (
                          <div>
                            <p className="text-lg font-bold text-[#53745D]">
                              {formatCurrency(service.discountPrice)}
                            </p>
                            <p className="text-sm text-gray-400 line-through">
                              {formatCurrency(service.price)}
                            </p>
                          </div>
                        ) : (
                          <p className="text-lg font-bold text-[#53745D]">
                            {formatCurrency(service.price)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Informations client */}
          {booking.client && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {t("shared.client")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  {booking.client.avatar ? (
                    <Image
                      src={booking.client.avatar}
                      alt={`${booking.client.firstName} ${booking.client.lastName}`}
                      width={60}
                      height={60}
                      className="h-15 w-15 rounded-full object-cover"
                    />
                  ) : (
                    <Avatar className="h-15 w-15">
                      <AvatarFallback className="bg-[#F0F4F1] text-[#53745D]">
                        {booking.client.firstName.charAt(0)}
                        {booking.client.lastName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">
                      {booking.client.firstName} {booking.client.lastName}
                    </h3>
                    <div className="flex flex-col xl:flex-row  gap-4 mt-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <p className="text-sm text-gray-600">
                          {booking.client.email}
                        </p>
                      </div>
                      {booking.client.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-600">
                            {booking.client.phone}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      router.push(`/admin/users/${booking.clientId}`)
                    }
                  >
                    {t("detail.viewProfile")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Informations salon */}
          {booking.salon && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  {t("shared.salon")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {booking.salon.name}
                    </h3>
                    {booking.salon.address && (
                      <div className="flex items-start gap-2 mt-2">
                        <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                        <p className="text-sm text-gray-600">
                          {booking.salon.address.street && (
                            <span>{booking.salon.address.street}, </span>
                          )}
                          {booking.salon.address.city}
                          {booking.salon.address.postalCode && (
                            <span> {booking.salon.address.postalCode}</span>
                          )}
                          {booking.salon.address.province && (
                            <span>, {booking.salon.address.province}</span>
                          )}
                        </p>
                      </div>
                    )}
                    <div className="flex items-center gap-4 mt-3">
                      {booking.salon.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-600">
                            {booking.salon.email}
                          </p>
                        </div>
                      )}
                      {booking.salon.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-600">
                            {booking.salon.phone}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      router.push(`/admin/salons/${booking.salonId}`)
                    }
                  >
                    {t("detail.viewSalon")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Colonne latérale */}
        <div className="space-y-6">
          {/* Paiement */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                {t("detail.payment")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-2">
                  {t("detail.paymentStatus")}
                </p>
                {booking.paymentStatus ? (
                  <PaymentStatusBadge status={booking.paymentStatus} t={tb} />
                ) : (
                  <Badge variant="outline" className="bg-gray-50 text-gray-700">
                    {t("detail.undefinedStatus")}
                  </Badge>
                )}
              </div>

              {booking.payment && (
                <>
                  <div className="space-y-2 pt-2 border-t">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        {t("detail.subtotal")}
                      </span>
                      <span className="text-sm font-medium text-gray-900">
                        {formatCurrency(booking.payment.subtotal)}
                      </span>
                    </div>
                    {booking.payment.tax > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">
                          {t("detail.taxes")}
                        </span>
                        <span className="text-sm font-medium text-gray-900">
                          {formatCurrency(booking.payment.tax)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-sm font-semibold text-gray-900">
                        {t("detail.total")}
                      </span>
                      <span className="text-lg font-bold text-[#53745D]">
                        {formatCurrency(booking.payment.total)}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {booking.actualPaidAmount !== undefined &&
                booking.actualPaidAmount !== null && (
                  <div className="pt-2 border-t">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-[#53745D]">
                        {t("detail.amountPaid")}
                      </span>
                      <span className="text-lg font-bold text-[#53745D]">
                        {formatCurrency(booking.actualPaidAmount)}
                      </span>
                    </div>
                  </div>
                )}

              {booking.paidAt && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-gray-500">{t("detail.paidAt")}</p>
                  <p className="text-sm font-medium">
                    {formatDate(booking.paidAt, t("formats.dateTime"))}
                  </p>
                </div>
              )}

              {booking.paymentIntentId && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-gray-500">
                    {t("detail.paymentIntentId")}
                  </p>
                  <p className="text-xs font-mono break-all">
                    {booking.paymentIntentId}
                  </p>
                </div>
              )}

              {booking.stripeSessionId && (
                <div className="pt-2 border-t">
                  <p className="text-xs text-gray-500">
                    {t("detail.stripeSessionId")}
                  </p>
                  <p className="text-xs font-mono break-all">
                    {booking.stripeSessionId}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Informations système */}
          <Card>
            <CardHeader>
              <CardTitle>{t("detail.system")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">{t("detail.createdAt")}</p>
                <p className="text-sm font-medium">
                  {formatDate(booking.createdAt, t("formats.dateTime"))}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t("detail.updatedAt")}</p>
                <p className="text-sm font-medium">
                  {formatDate(booking.updatedAt, t("formats.dateTime"))}
                </p>
              </div>
              {booking.serviceAddressId && (
                <div>
                  <p className="text-sm text-gray-500">
                    {t("detail.serviceAddressId")}
                  </p>
                  <p className="text-xs font-mono break-all">
                    {booking.serviceAddressId}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions rapides */}
          <Card>
            <CardHeader>
              <CardTitle>{t("detail.actions")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => router.push("/admin/bookings")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t("detail.backToList")}
              </Button>
              {booking.clientId && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    router.push(`/admin/users/${booking.clientId}`)
                  }
                >
                  <User className="h-4 w-4 mr-2" />
                  {t("detail.viewClient")}
                </Button>
              )}
              {booking.salonId && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    router.push(`/admin/salons/${booking.salonId}`)
                  }
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  {t("detail.viewSalon")}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
}
