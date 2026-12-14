"use client";

import { AdminListLayout } from "@/app/components/AdminListLayout";
import ButtonExport from "@/app/components/ButtonExport";
import { useGetBookings } from "@/app/data/hooks";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookingStatusBadge, PaymentStatusBadge } from "@/utils/statusUtils";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import { useRouter } from "@/i18n/navigation";
import dayjs from "dayjs";
import { ADMIN, EMPLOYEE, OWNER } from "@/shared/constantes";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

interface Payment {
  id: string;
  bookingId: string;
  status: string;
  amount: number;
  subtotal: number;
  tax: number;
  paidAt?: string;
  paymentIntentId?: string;
  amountPaidByClient?: number; // Montant réellement payé par le client (depuis Stripe)
  booking?: {
    id: string;
    status: string;
    appointmentStartDateTime: string;
    client?: {
      firstName: string;
      lastName: string;
    };
    salon?: {
      name: string;
    };
  };
  createdAt: string;
}

export default function PaymentsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useTranslations("proBookings");
  const tb = useTranslations("booking");
  const locale = useLocale();
  const formatDate = (value: string, template: string) =>
    dayjs(value).locale(dayjsLocale(locale)).format(template);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const user = session?.user as { role?: string; salonId?: string } | undefined;
  const isSalonPro = user?.role === OWNER || user?.role === EMPLOYEE;

  const bookingParams = useMemo(() => {
    if (user?.role === ADMIN) return undefined;
    if (isSalonPro && user?.salonId) return { salonId: user.salonId };
    return undefined;
  }, [user?.role, user?.salonId, isSalonPro]);

  const { data: bookingsData, isLoading } = useGetBookings(bookingParams);

  const exportParams = useMemo(
    () => ({
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      ...(bookingParams?.salonId ? { salonId: bookingParams.salonId } : {}),
    }),
    [statusFilter, bookingParams?.salonId],
  );

  if (!session) {
    return (
      <p className="text-center mt-10">{t("shared.loginRequired")}</p>
    );
  }

  if (isSalonPro && !user?.salonId) {
    return (
      <p className="text-center mt-10 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-4 max-w-lg mx-auto">
        {t("payments.noSalon")}
      </p>
    );
  }

  // Transformer les bookings en paiements en utilisant l'objet payment
  const payments: Payment[] =
    bookingsData?.data
      ?.filter((booking: any) => booking.payment) // Filtrer seulement les bookings avec un objet payment
      .map((booking: any) => {
        const payment = booking.payment;
        const total = payment?.total || 0;

        return {
          id: payment?.id || booking.paymentIntentId || booking.id,
          bookingId: booking.id,
          status: payment?.paymentStatus || booking.paymentStatus || "PENDING",
          amount: total,
          subtotal: payment?.subtotal || 0,
          tax: payment?.tax || 0,
          paidAt: payment?.paidAt || booking.paidAt,
          paymentIntentId: payment?.paymentIntentId || booking.paymentIntentId,
          amountPaidByClient: booking.actualPaidAmount ?? undefined, // Utiliser actualPaidAmount du serveur
          booking: {
            id: booking.id,
            status: booking.status,
            appointmentStartDateTime: booking.appointmentStartDateTime,
            client: booking.client,
            salon: booking.salon,
          },
          createdAt: payment?.createdAt || booking.createdAt,
        };
      }) || [];

  // Filtrer par statut
  const filteredData = payments.filter((payment) => {
    if (statusFilter === "all") return true;
    return payment.status === statusFilter;
  });

  const handleView = (payment: Payment) => {
    router.push(`/admin/bookings/${payment.bookingId}`);
  };

  const formatCurrency = (amount: number) => {
    // Les montants sont déjà en centimes dans la base de données
    return new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency: "CAD",
    }).format(amount / 100);
  };

  const columns = [
    {
      key: "client",
      header: t("shared.client"),
      render: (payment: Payment) => (
        <div>
          <div className="font-medium">
            {payment.booking?.client?.firstName}{" "}
            {payment.booking?.client?.lastName}
          </div>
        </div>
      ),
    },
    {
      key: "salon",
      header: t("shared.salon"),
      render: (payment: Payment) => (
        <div className="font-medium">
          {payment.booking?.salon?.name || t("shared.notAvailable")}
        </div>
      ),
    },
    {
      key: "amount",
      header: t("payments.columns.amount"),
      render: (payment: Payment) => (
        <div>
          {payment.amountPaidByClient !== undefined && (
            <div className="text-xs font-semibold text-[#53745D] mt-1">
              {t("payments.paid", {
                amount: formatCurrency(payment.amountPaidByClient),
              })}
            </div>
          )}
          <div className="font-medium text-[#53745D]">
            {t("payments.total", { amount: formatCurrency(payment.amount) })}
          </div>

          {/* <div className="text-xs text-gray-500 mt-1">
            Sous-total: {formatCurrency(payment.subtotal)}
          </div> */}
          {/* {payment.tax > 0 && (
            <div className="text-xs text-gray-500">
              Taxes: {formatCurrency(payment.tax)}
            </div>
          )} */}
        </div>
      ),
    },
    {
      key: "status",
      header: t("shared.status"),
      render: (payment: Payment) => (
        <PaymentStatusBadge status={payment.status} t={tb} />
      ),
    },
    {
      key: "bookingStatus",
      header: t("payments.columns.booking"),
      render: (payment: Payment) =>
        payment.booking ? (
          <BookingStatusBadge status={payment.booking.status} t={tb} />
        ) : (
          <span className="text-sm text-gray-500">
            {t("shared.notAvailable")}
          </span>
        ),
    },
    {
      key: "date",
      header: t("shared.date"),
      render: (payment: Payment) => (
        <div className="text-sm">
          <div className="font-medium">
            {payment.paidAt
              ? formatDate(payment.paidAt, t("formats.mediumDate"))
              : formatDate(payment.createdAt, t("formats.mediumDate"))}
          </div>
          {payment.paidAt && (
            <div className="text-xs text-gray-500">
              {formatDate(payment.paidAt, "HH:mm")}
            </div>
          )}
        </div>
      ),
    },
    // {
    //   key: "paymentId",
    //   header: "ID Paiement",
    //   render: (payment: Payment) => (
    //     <div className="text-xs font-mono text-gray-500">
    //       {payment.paymentIntentId ? (
    //         <Badge variant="outline" className="font-mono text-xs">
    //           {payment.paymentIntentId.slice(0, 20)}...
    //         </Badge>
    //       ) : (
    //         <span className="text-gray-400">N/A</span>
    //       )}
    //     </div>
    //   ),
    // },
  ];

  const filterComponent = (
    <Select value={statusFilter} onValueChange={setStatusFilter}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder={t("shared.filterByStatus")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{t("payments.filter.all")}</SelectItem>
        <SelectItem value="PENDING">{t("payments.filter.pending")}</SelectItem>
        <SelectItem value="PAID">{t("payments.filter.paid")}</SelectItem>
        <SelectItem value="PARTIALLY_PAID">
          {t("payments.filter.partiallyPaid")}
        </SelectItem>
        <SelectItem value="REFUNDED">{t("payments.filter.refunded")}</SelectItem>
        <SelectItem value="FAILED">{t("payments.filter.failed")}</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <AdminListLayout
      title={t("payments.title")}
      data={filteredData}
      isLoading={isLoading}
      columns={columns}
      searchKeys={["id", "status", "paymentIntentId"]}
      onView={handleView}
      emptyMessage={t("payments.empty")}
      filterComponent={filterComponent}
      headerActions={
        <ButtonExport
          endpoint="bookings/payments"
          exportParams={exportParams}
          fileNamePrefix="paiements"
        />
      }
    />
  );
}
