"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { BookingDetailsModal } from "@/app/components/BookingDetailsModal";
import { GenericModal } from "@/app/components/GenericModal";
import { useGetSalon, useGetSalonBookings } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { dayjsLocale } from "@/i18n/format";
import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";
import isoWeek from "dayjs/plugin/isoWeek";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  List,
  User,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Calendar as BigCalendar, dayjsLocalizer } from "react-big-calendar";
import "react-big-calendar/lib/css/react-big-calendar.css";

dayjs.extend(isBetween);
dayjs.extend(isoWeek);

const localizer = dayjsLocalizer(dayjs);

// Palette de couleurs pour les employés
const EMPLOYEE_PALETTE = [
  "#53745D",
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#06B6D4",
];

const STATUS_DEFAULT_COLOR = "#94A3B8";

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role?: string;
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

function EmployeeChip({
  employee,
  color,
  selected,
  onClick,
}: {
  employee: Employee;
  color: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
        selected
          ? "border-transparent text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
      }`}
      style={selected ? { backgroundColor: color } : {}}
    >
      {employee.avatar ? (
        <img
          src={employee.avatar}
          alt={employee.firstName}
          className="h-5 w-5 rounded-full object-cover"
        />
      ) : (
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
          style={{ backgroundColor: selected ? "rgba(255,255,255,0.3)" : color }}
        >
          {getInitials(employee.firstName, employee.lastName)}
        </span>
      )}
      {employee.firstName} {employee.lastName}
    </button>
  );
}

export default function CalendrierPage() {
  const t = useTranslations("proSalon.calendar");
  const locale = useLocale();
  // Langue dayjs de la page : noms de jours / mois et premier jour de la semaine
  // (lundi en français, dimanche en anglais canadien), pour l'affichage comme
  // pour la période chargée.
  const dl = dayjsLocale(locale);
  const { data: session } = useSession();
  const user = session?.user as { role?: string; salonId?: string } | undefined;
  const salonId = user?.salonId ?? "";

  const [view, setView] = useState<"month" | "week" | "day">("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // null = tous les employés
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  // Récupérer le salon pour avoir la liste des employés
  const { data: salonRes } = useGetSalon(salonId);
  const salon = (salonRes as any)?.data ?? (salonRes as any);

  const employees: Employee[] = useMemo(() => {
    const list: Employee[] = [];
    // Ajouter le propriétaire si disponible
    if (salon?.owner) {
      list.push({ ...salon.owner, role: "OWNER" });
    }
    // Ajouter les employés
    if (Array.isArray(salon?.employees)) {
      salon.employees.forEach((e: Employee) => list.push(e));
    }
    return list;
  }, [salon]);

  // Map id → couleur déterministe
  const employeeColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    employees.forEach((e, i) => {
      map[e.id] = EMPLOYEE_PALETTE[i % EMPLOYEE_PALETTE.length];
    });
    return map;
  }, [employees]);

  const rangeStart = useMemo(() => {
    if (view === "month")
      return dayjs(currentDate).startOf("month").subtract(7, "day").format("YYYY-MM-DD");
    if (view === "week")
      return dayjs(currentDate).locale(dl).startOf("week").format("YYYY-MM-DD");
    return dayjs(currentDate).format("YYYY-MM-DD");
  }, [currentDate, view, dl]);

  const rangeEnd = useMemo(() => {
    if (view === "month")
      return dayjs(currentDate).endOf("month").add(7, "day").format("YYYY-MM-DD");
    if (view === "week")
      return dayjs(currentDate).locale(dl).endOf("week").format("YYYY-MM-DD");
    return dayjs(currentDate).add(1, "day").format("YYYY-MM-DD");
  }, [currentDate, view, dl]);

  const { data: bookingsRes, isLoading } = useGetSalonBookings(salonId, {
    startDate: rangeStart,
    endDate: rangeEnd,
    limit: 100,
    status: "CONFIRMED",
    ...(selectedEmployeeId ? { employeeIds: selectedEmployeeId } : {}),
  });

  const bookings: any[] = useMemo(() => {
    const raw = bookingsRes as any;
    if (!raw) return [];
    return Array.isArray(raw.data) ? raw.data : raw.data?.bookings ?? [];
  }, [bookingsRes]);

  const events = useMemo(
    () =>
      bookings.map((b: any) => {
        const clientName = b.client
          ? `${b.client.firstName} ${b.client.lastName}`
          : t("client");
        const employeeName = b.employee
          ? `${b.employee.firstName} ${b.employee.lastName}`
          : null;
        return {
          id: b.id,
          title: employeeName ? `${clientName} · ${employeeName}` : clientName,
          start: new Date(b.appointmentStartDateTime),
          end: new Date(b.appointmentEndDateTime),
          resource: b,
        };
      }),
    [bookings, t],
  );

  const eventPropGetter = (event: any) => {
    const empId: string | undefined = event.resource?.employee?.id;
    const bg = empId && employeeColorMap[empId]
      ? employeeColorMap[empId]
      : STATUS_DEFAULT_COLOR;
    return {
      style: {
        backgroundColor: bg,
        borderColor: bg,
        color: "#fff",
        borderRadius: "6px",
        fontSize: "12px",
        padding: "2px 6px",
      },
    };
  };

  const navigate = (dir: 1 | -1) => {
    const unit = view === "month" ? "month" : view === "week" ? "week" : "day";
    setCurrentDate(dayjs(currentDate).add(dir, unit).toDate());
  };

  const periodLabel = useMemo(() => {
    const current = dayjs(currentDate).locale(dl);
    if (view === "month") return current.format(t("formats.month"));
    if (view === "week") {
      const start = current.startOf("week");
      const end = current.endOf("week");
      return `${start.format(t("formats.weekStart"))} – ${end.format(t("formats.weekEnd"))}`;
    }
    return current.format(t("formats.day"));
  }, [currentDate, view, dl, t]);

  const calendarMessages = useMemo(
    () => ({
      allDay: t("bigCalendar.allDay"),
      previous: t("bigCalendar.previous"),
      next: t("bigCalendar.next"),
      today: t("bigCalendar.today"),
      month: t("bigCalendar.month"),
      week: t("bigCalendar.week"),
      day: t("bigCalendar.day"),
      agenda: t("bigCalendar.agenda"),
      date: t("bigCalendar.date"),
      time: t("bigCalendar.time"),
      event: t("bigCalendar.event"),
      noEventsInRange: t("bigCalendar.noEventsInRange"),
      showMore: (total: number) => t("bigCalendar.showMore", { count: total }),
    }),
    [t],
  );

  if (!salonId) {
    return (
      <PageWrapper title={t("title")}>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 text-sm">
          {t("noSalon")}
        </p>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title={t("pageTitle")}>
      {/* Toolbar navigation */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(new Date())}
          >
            {t("today")}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="font-semibold text-slate-800 capitalize">{periodLabel}</span>
        </div>

        {/* Vue selector */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
          {(["day", "week", "month"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                view === v
                  ? "bg-[#53745D] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {v === "day" && <Clock className="h-3 w-3" />}
              {v === "week" && <List className="h-3 w-3" />}
              {v === "month" && <LayoutGrid className="h-3 w-3" />}
              {t(`views.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Filtre par employé */}
      {employees.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <User className="h-3.5 w-3.5" />
            {t("employeeFilter")}
          </span>
          {/* Chip "Tous" */}
          <button
            onClick={() => setSelectedEmployeeId(null)}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
              selectedEmployeeId === null
                ? "border-transparent bg-slate-800 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            }`}
          >
            {t("all")}
            {selectedEmployeeId === null && bookings.length > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] tabular-nums">
                {bookings.length}
              </span>
            )}
          </button>

          {employees.map((emp) => {
            const color = employeeColorMap[emp.id] ?? "#53745D";
            const count = selectedEmployeeId === emp.id ? bookings.length : undefined;
            return (
              <EmployeeChip
                key={emp.id}
                employee={emp}
                color={color}
                selected={selectedEmployeeId === emp.id}
                onClick={() =>
                  setSelectedEmployeeId(
                    selectedEmployeeId === emp.id ? null : emp.id,
                  )
                }
              />
            );
          })}

          {/* Légende couleurs (mode "Tous") */}
          {selectedEmployeeId === null && employees.length > 1 && (
            <span className="ml-2 text-xs text-slate-400">
              {t("colorLegend")}
            </span>
          )}
        </div>
      )}

      {/* Calendrier */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <style>{`
          .rbc-toolbar { display: none; }
          .rbc-header { background: #F8FAFC; font-size: 12px; font-weight: 600; color: #475569; padding: 8px; }
          .rbc-today { background-color: #F0F4F1 !important; }
          .rbc-current-time-indicator { background-color: #53745D; }
          .rbc-event:focus { outline: none; }
          .rbc-show-more { color: #53745D; font-size: 11px; }
          .rbc-time-slot { font-size: 11px; color: #94A3B8; }
          .rbc-allday-cell { font-size: 11px; }
        `}</style>
        {isLoading ? (
          <div className="flex h-[600px] items-center justify-center text-slate-400">
            <div className="text-center">
              <Calendar className="mx-auto mb-2 h-8 w-8 animate-pulse" />
              <p className="text-sm">{t("loading")}</p>
            </div>
          </div>
        ) : (
          <BigCalendar
            localizer={localizer}
            events={events}
            view={view}
            onView={() => {}}
            date={currentDate}
            onNavigate={setCurrentDate}
            onSelectEvent={(event: any) => {
              setSelectedBooking(event.resource);
              setIsModalOpen(true);
            }}
            eventPropGetter={eventPropGetter}
            messages={calendarMessages}
            culture={dl}
            style={{ height: 650, padding: "8px" }}
            popup
            tooltipAccessor={(event: any) => {
              const b = event.resource;
              const services =
                b?.bookedServices?.map((s: any) => s.serviceName).join(", ") ?? "";
              const emp = b?.employee
                ? `${b.employee.firstName} ${b.employee.lastName}`
                : "";
              return [event.title, services, emp].filter(Boolean).join(" — ");
            }}
          />
        )}
      </div>

      {/* Modal détail */}
      <GenericModal
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsModalOpen(false);
            setSelectedBooking(null);
          }
        }}
        title={t("detailsTitle")}
        size="2xl"
      >
        <BookingDetailsModal booking={selectedBooking} />
      </GenericModal>
    </PageWrapper>
  );
}
