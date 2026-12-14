"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import {
  useGetSalon,
  useGetSalonBookings,
  useGetSalonDashboardStats,
  useGetSalonMonthlyRevenue,
  useGetSalonPopularServices,
} from "@/app/data/hooks";
import { BookingStatusBadge } from "@/utils/statusUtils";
import { dayjsLocale, intlLocale } from "@/i18n/format";
import { Link } from "@/i18n/navigation";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  DollarSign,
  ExternalLink,
  Loader2,
  Scissors,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Calendar as BigCalendar, dayjsLocalizer } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { StripeSetupBanner } from "../encaissement/StripeSetupBanner";
import { DashboardHero } from "./components/DashboardHero";

dayjs.extend(isoWeek);

const localizer = dayjsLocalizer(dayjs);

const formatCad = (cents: number, locale: string) =>
  new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
  }).format(cents / 100);

/** Montant en dollars entiers (axe et infobulle du graphique de revenus). */
const formatWholeCad = (dollars: number, locale: string) =>
  new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(dollars);

const BRAND = "#53745D";
const CHART_COLORS = ["#53745D", "#7A9B82", "#A3BDA8", "#C4D4C7", "#E0EAE2"];

interface KpiCardProps {
  label: string;
  appointments: number;
  revenue: number;
  icon: React.ReactNode;
  /** Carte cumul : mise en avant pour servir de repère « toutes mes réservations ». */
  highlighted?: boolean;
}

function KpiCard({
  label,
  appointments,
  revenue,
  icon,
  highlighted = false,
}: KpiCardProps) {
  const t = useTranslations("pro.salonDashboard.kpi");
  const locale = useLocale();
  return (
    <div
      className={`rounded-xl border p-5 shadow-sm flex flex-col gap-3 transition-shadow hover:shadow-md ${
        highlighted
          ? "border-[#53745D]/40 bg-[#F0F4F1]"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <div
          className={`rounded-full p-2 text-[#53745D] ${
            highlighted ? "bg-white" : "bg-[#F0F4F1]"
          }`}
        >
          {icon}
        </div>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-3xl font-bold text-slate-900">{appointments}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {t("appointments")}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold text-[#53745D]">{formatCad(revenue, locale)}</p>
          <p className="text-xs text-slate-500">{t("revenue")}</p>
        </div>
      </div>
    </div>
  );
}

export function SalonProDashboard({ salonId }: { salonId: string }) {
  const t = useTranslations("pro.salonDashboard");
  const tBooking = useTranslations("booking");
  const locale = useLocale();
  const currentYear = new Date().getFullYear();
  const today = dayjs().format("YYYY-MM-DD");

  const [bookingsOpen, setBookingsOpen] = useState(true);

  const { data: salonData } = useGetSalon(salonId);
  const salonName: string | undefined =
    (salonData as any)?.data?.name ?? (salonData as any)?.name;

  const { data: dashboardData, isLoading: dashLoading } =
    useGetSalonDashboardStats(salonId);
  const { data: monthlyData, isLoading: monthlyLoading } =
    useGetSalonMonthlyRevenue(salonId, { year: currentYear });
  const { data: popularData, isLoading: popularLoading } =
    useGetSalonPopularServices(salonId, 5);
  const { data: bookingsData, isLoading: bookingsLoading } =
    useGetSalonBookings(salonId, { limit: 8, offset: 0 });
  const { data: todayBookingsData, isLoading: todayLoading } =
    useGetSalonBookings(salonId, {
      startDate: today,
      endDate: dayjs().add(1, "day").format("YYYY-MM-DD"),
      status: "CONFIRMED",
      limit: 100,
    });

  const stats = (dashboardData as any)?.data;
  const monthlyRevenue: { month: number; revenue: number }[] =
    (monthlyData as any)?.data ?? [];
  const popularServices: { serviceName: string; bookings: number }[] =
    (popularData as any)?.data ?? [];
  const recentBookings: any[] = Array.isArray((bookingsData as any)?.data)
    ? (bookingsData as any).data
    : (bookingsData as any)?.data?.bookings ?? [];

  // La liste est tronquée à 8 : afficher `recentBookings.length` dans le badge
  // laisserait croire que le salon n'a que 8 réservations.
  const totalBookings: number =
    (bookingsData as any)?.pagination?.total ?? recentBookings.length;

  const todayBookings: any[] = Array.isArray((todayBookingsData as any)?.data)
    ? (todayBookingsData as any).data
    : (todayBookingsData as any)?.data?.bookings ?? [];

  const calendarEvents = todayBookings.map((b: any) => ({
    id: b.id,
    title: b.client
      ? `${b.client.firstName} ${b.client.lastName}`
      : t("client"),
    start: new Date(b.appointmentStartDateTime),
    end: new Date(b.appointmentEndDateTime),
    resource: b,
  }));

  const monthFormatter = new Intl.DateTimeFormat(intlLocale(locale), {
    month: "short",
  });
  const chartData = monthlyRevenue.map((m) => ({
    month: monthFormatter.format(new Date(currentYear, m.month - 1, 1)),
    revenus: Math.round(m.revenue / 100),
  }));

  const calendarMessages = useMemo(
    () => ({
      allDay: t("calendar.allDay"),
      previous: "",
      next: "",
      today: "",
      month: t("calendar.month"),
      week: t("calendar.week"),
      day: t("calendar.day"),
      agenda: t("calendar.agenda"),
      date: t("calendar.date"),
      time: t("calendar.time"),
      event: t("calendar.event"),
      noEventsInRange: t("calendar.noEventsInRange"),
      showMore: (total: number) => t("calendar.showMore", { count: total }),
    }),
    [t],
  );

  if (dashLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-10 w-10 animate-spin text-[#53745D]" />
      </div>
    );
  }

  if (!stats || typeof stats.code === "number") {
    return (
      <PageWrapper title={t("title")}>
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700 text-sm">
          {t("loadError")}
        </p>
      </PageWrapper>
    );
  }

  return (
    <div className="container mx-auto px-2 py-6">
      <DashboardHero
        subtitle={
          salonName
            ? t("subtitleWithName", { name: salonName })
            : t("subtitle")
        }
        highlights={[
          {
            label: t("appointmentsToday"),
            value: stats.today?.appointments ?? 0,
          },
          {
            label: t("revenueToday"),
            value: formatCad(stats.today?.revenue ?? 0, locale),
          },
        ]}
        actions={[
          {
            label: t("actions.calendar"),
            href: "/admin/calendrier",
            icon: Calendar,
          },
          {
            label: t("actions.myServices"),
            href: "/admin/mes-services",
            icon: Scissors,
          },
          {
            label: t("actions.myShop"),
            href: "/admin/ma-boutique",
            icon: ShoppingBag,
          },
          {
            label: t("actions.payments"),
            href: "/admin/payments",
            icon: DollarSign,
          },
          {
            label: t("actions.viewMySite"),
            href: `/salon/${salonId}`,
            icon: ExternalLink,
            external: true,
          },
        ]}
      />

      <StripeSetupBanner className="mt-6" />

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label={t("kpi.total")}
          appointments={stats.total?.appointments ?? 0}
          revenue={stats.total?.revenue ?? 0}
          icon={<Users className="h-4 w-4" />}
          highlighted
        />
        <KpiCard
          label={t("kpi.today")}
          appointments={stats.today?.appointments ?? 0}
          revenue={stats.today?.revenue ?? 0}
          icon={<Calendar className="h-4 w-4" />}
        />
        <KpiCard
          label={t("kpi.yesterday")}
          appointments={stats.yesterday?.appointments ?? 0}
          revenue={stats.yesterday?.revenue ?? 0}
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label={t("kpi.last7Days")}
          appointments={stats.last7Days?.appointments ?? 0}
          revenue={stats.last7Days?.revenue ?? 0}
          icon={<Calendar className="h-4 w-4" />}
        />
        <KpiCard
          label={t("kpi.last30Days")}
          appointments={stats.last30Days?.appointments ?? 0}
          revenue={stats.last30Days?.revenue ?? 0}
          icon={<DollarSign className="h-4 w-4" />}
        />
      </div>

      {/* Charts row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Monthly revenue chart */}
        <div className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">
                {t("monthlyRevenue")}
              </h3>
              <p className="text-xs text-slate-500">{currentYear}</p>
            </div>
            {monthlyLoading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={BRAND} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={BRAND} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatWholeCad(v, locale)}
                />
                <Tooltip
                  formatter={(v: number) => [
                    formatWholeCad(v, locale),
                    t("revenueSeries"),
                  ]}
                  labelFormatter={(l) => t("monthLabel", { label: l })}
                />
                <Area
                  type="monotone"
                  dataKey="revenus"
                  stroke={BRAND}
                  strokeWidth={2.5}
                  fill="url(#colorRevenue)"
                  dot={{ r: 3, fill: BRAND }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-slate-400">
              {t("noDataForYear", { year: currentYear })}
            </div>
          )}
        </div>

        {/* Popular services */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">
                {t("popularServices")}
              </h3>
              <p className="text-xs text-slate-500">
                {t("popularServicesCaption")}
              </p>
            </div>
            {popularLoading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
          </div>
          {popularServices.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={popularServices}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="serviceName" tick={{ fontSize: 11 }} width={90} />
                <Tooltip
                  formatter={(v: number) => [`${v}`, t("bookingsSeries")]}
                />
                <Bar dataKey="bookings" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {popularServices.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-slate-400">
              <div className="text-center">
                <Scissors className="mx-auto mb-2 h-8 w-8 opacity-30" />
                {t("noPopularServices")}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Calendrier du jour + Dernières réservations — côte à côte en grand écran */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2 xl:items-start">

      {/* Calendrier du jour */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-slate-900">
              {t("todaySchedule")}
            </h3>
            <p className="text-xs text-slate-500 capitalize mt-0.5">
              {new Intl.DateTimeFormat(intlLocale(locale), {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(new Date())}{" "}
              · {t("confirmedAppointments", { count: calendarEvents.length })}
            </p>
          </div>
          <Link
            href="/admin/calendrier"
            className="flex items-center gap-1 text-sm font-medium text-[#53745D] hover:underline"
          >
            {t("fullCalendar")} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <style>{`
          .dashboard-cal .rbc-toolbar { display: none; }
          .dashboard-cal .rbc-header { display: none; }
          .dashboard-cal .rbc-time-header { display: none; }
          .dashboard-cal .rbc-today { background-color: #F0F4F1 !important; }
          .dashboard-cal .rbc-current-time-indicator { background-color: #53745D; height: 2px; }
          .dashboard-cal .rbc-event { background-color: #53745D; border-color: #53745D; border-radius: 6px; font-size: 12px; }
          .dashboard-cal .rbc-event:focus { outline: none; }
          .dashboard-cal .rbc-time-slot { font-size: 11px; color: #94A3B8; }
          .dashboard-cal .rbc-time-gutter .rbc-timeslot-group { border-color: #F1F5F9; }
          .dashboard-cal .rbc-time-content { border-color: #F1F5F9; }
        `}</style>

        {todayLoading ? (
          <div className="flex h-[380px] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#53745D]" />
          </div>
        ) : (
          <div className="dashboard-cal">
            <BigCalendar
              localizer={localizer}
              events={calendarEvents}
              view="day"
              onView={() => {}}
              date={new Date()}
              onNavigate={() => {}}
              messages={calendarMessages}
              culture={dayjsLocale(locale)}
              style={{ height: 420 }}
              toolbar={false}
              tooltipAccessor={(event: any) => {
                const b = event.resource;
                return b?.bookedServices?.map((s: any) => s.serviceName).join(", ") ?? "";
              }}
            />
          </div>
        )}
      </div>

      {/* Dernières réservations — collapsable */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <button
          onClick={() => setBookingsOpen((o) => !o)}
          className="flex w-full items-center justify-between px-5 py-4 text-left"
        >
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-slate-900">
              {t("recentBookings")}
            </h3>
            {totalBookings > 0 && (
              <span className="rounded-full bg-[#F0F4F1] px-2 py-0.5 text-xs font-semibold text-[#53745D]">
                {totalBookings}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/bookings"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 text-sm font-medium text-[#53745D] hover:underline"
            >
              {t("viewAll")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {bookingsOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </div>
        </button>

        {bookingsOpen && (
          <>
            {bookingsLoading ? (
              <div className="flex justify-center border-t border-slate-100 py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[#53745D]" />
              </div>
            ) : recentBookings.length === 0 ? (
              <p className="border-t border-slate-100 px-5 py-8 text-center text-sm text-slate-400">
                {t("noBookingsYet")}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {recentBookings.map((booking: any) => {
                  const clientName = booking.client
                    ? `${booking.client.firstName} ${booking.client.lastName}`
                    : t("unknownClient");
                  const service = booking.bookedServices?.[0]?.serviceName ?? "—";
                  const date = dayjs(booking.appointmentStartDateTime)
                    .locale(dayjsLocale(locale))
                    .format("D MMM YYYY, HH:mm");
                  return (
                    <li
                      key={booking.id}
                      className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900 truncate">{clientName}</p>
                        <p className="text-xs text-slate-500 truncate">{service}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <p className="text-xs text-slate-500 hidden sm:block">{date}</p>
                        <BookingStatusBadge status={booking.status} t={tBooking} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      </div>{/* fin grid 2 colonnes */}
    </div>
  );
}
