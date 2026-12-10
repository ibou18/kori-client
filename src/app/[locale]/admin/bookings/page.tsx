"use client";

import { AdminListLayout } from "@/app/components/AdminListLayout";
import ButtonExport from "@/app/components/ButtonExport";
import { BookingDetailsModal } from "@/app/components/BookingDetailsModal";
import { GenericModal } from "@/app/components/GenericModal";
import { useGetBookings } from "@/app/data/hooks";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatShortReference } from "@/utils/bookingReference";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import { useRouter } from "@/i18n/navigation";
import { BookingStatusBadge, PaymentStatusBadge } from "@/utils/statusUtils";
import { message } from "antd";
import dayjs from "dayjs";
import { ADMIN, EMPLOYEE, OWNER } from "@/shared/constantes";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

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
    paymentStatus: string;
  };
  actualPaidAmount?: number;
  createdAt: string;
}

/** Montants API en centimes → affichage CAD avec 2 décimales. */
function formatCadFromCents(
  cents: number | undefined | null,
  locale: string,
): string {
  if (cents === undefined || cents === null) return "—";
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export default function BookingsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const t = useTranslations("proBookings");
  const tb = useTranslations("booking");
  const locale = useLocale();
  const formatDate = (value: string, template: string) =>
    dayjs(value).locale(dayjsLocale(locale)).format(template);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const user = session?.user as { role?: string; salonId?: string } | undefined;
  const isSalonPro = user?.role === OWNER || user?.role === EMPLOYEE;

  const bookingParams = useMemo(() => {
    if (user?.role === ADMIN) return undefined;
    if (isSalonPro && user?.salonId) return { salonId: user.salonId };
    return undefined;
  }, [user?.role, user?.salonId, isSalonPro]);

  const { data, isLoading } = useGetBookings(bookingParams);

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
        {t("list.noSalon")}
      </p>
    );
  }

  // Filtrer par statut
  const filteredData = data?.data?.filter((booking: Booking) => {
    if (statusFilter === "all") return true;
    return booking.status === statusFilter;
  });

  const handleDelete = () => {
    // TODO: Implémenter la suppression de réservation
    message.warning(t("list.deleteUnavailable"));
  };

  const handleView = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsModalOpen(true);
  };

  const handleEdit = (booking: Booking) => {
    router.push(`/admin/bookings/${booking.id}/edit`);
  };

  const columns = [
    {
      key: "reference",
      header: t("list.columns.reference"),
      render: (booking: Booking) => (
        <span className="font-mono text-sm font-semibold text-[#53745D]">
          {formatShortReference(booking.id)}
        </span>
      ),
    },
    {
      key: "client",
      header: t("shared.client"),
      render: (booking: Booking) => (
        <div>
          <div className="font-medium">
            {booking.client?.firstName} {booking.client?.lastName}
          </div>
          <div className="text-sm text-gray-600">{booking.client?.email}</div>
        </div>
      ),
    },
    {
      key: "salon",
      header: t("shared.salon"),
      render: (booking: Booking) => (
        <div className="font-medium">{booking.salon?.name || t("shared.notAvailable")}</div>
      ),
    },
    {
      key: "date",
      header: t("shared.date"),
      render: (booking: Booking) => (
        <div className="text-sm whitespace-nowrap tabular-nums">
          <div className="font-medium">
            {formatDate(booking.appointmentStartDateTime, t("formats.shortDate"))}
          </div>
          <div className="text-gray-600">
            {formatDate(booking.appointmentStartDateTime, "HH:mm")}–
            {formatDate(booking.appointmentEndDateTime, "HH:mm")}
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: t("list.columns.type"),
      render: (booking: Booking) => (
        <Badge variant="outline" className="bg-blue-50 text-blue-700">
          {booking.isHomeService ? t("shared.atHome") : t("shared.atSalon")}
        </Badge>
      ),
    },
    {
      key: "status",
      header: t("shared.status"),
      render: (booking: Booking) => (
        <BookingStatusBadge status={booking.status} t={tb} />
      ),
    },
    {
      key: "payment",
      header: t("list.columns.payment"),
      render: (booking: Booking) =>
        booking.paymentStatus ? (
          <PaymentStatusBadge status={booking.paymentStatus} t={tb} />
        ) : (
          <span className="text-sm text-gray-500">
            {t("shared.notAvailable")}
          </span>
        ),
    },
    {
      key: "amount",
      header: t("list.columns.totalAmount"),
      render: (booking: Booking) => (
        <div className="text-sm font-medium tabular-nums">
          {formatCadFromCents(
            (booking.payment?.subtotal || 0) + (booking.actualPaidAmount || 0),
            locale,
          )}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: t("list.columns.createdAt"),
      render: (booking: Booking) => (
        <div className="text-sm text-gray-600">
          {formatDate(booking.createdAt, t("formats.mediumDate"))}
        </div>
      ),
    },
  ];

  const filterComponent = (
    <Select value={statusFilter} onValueChange={setStatusFilter}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder={t("shared.filterByStatus")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{t("list.filter.all")}</SelectItem>
        <SelectItem value="DRAFT">{t("list.filter.draft")}</SelectItem>
        <SelectItem value="PENDING">{t("list.filter.pending")}</SelectItem>
        <SelectItem value="CONFIRMED">{t("list.filter.confirmed")}</SelectItem>
        <SelectItem value="IN_PROGRESS">{t("list.filter.inProgress")}</SelectItem>
        <SelectItem value="COMPLETED">{t("list.filter.completed")}</SelectItem>
        <SelectItem value="CANCELLED_BY_CLIENT">
          {t("list.filter.cancelledByClient")}
        </SelectItem>
        <SelectItem value="CANCELLED_BY_PROVIDER">
          {t("list.filter.cancelledByProvider")}
        </SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <>
      <AdminListLayout
        title={t("list.title")}
        data={filteredData}
        isLoading={isLoading}
        columns={columns}
        searchKeys={[
          "id",
          "clientId",
          "salonId",
          "status",
          "client.id",
          "client.firstName",
          "client.lastName",
          "client.email",
          "salon.id",
          "salon.name",
        ]}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        emptyMessage={t("list.empty")}
        filterComponent={filterComponent}
        headerActions={
          <ButtonExport
            endpoint="bookings"
            exportParams={exportParams}
            fileNamePrefix="reservations"
          />
        }
      />
      <GenericModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title={t("list.modal.title")}
        description={t("list.modal.description")}
        size="2xl"
      >
        <BookingDetailsModal booking={selectedBooking} />
      </GenericModal>
    </>
  );
}
