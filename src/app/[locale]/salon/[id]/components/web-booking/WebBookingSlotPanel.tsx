"use client";

import { getSalonBookingAvailabilityApi } from "@/app/data/services";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { dateFnsLocale } from "@/i18n/format";
import { addDays, format, startOfDay } from "date-fns";
import { Calendar as CalendarIcon, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import type {
  SalonBookingAvailabilityPayload,
  SalonBookingTimeSlot,
  WebBookingAssignmentMode,
  WebBookingStaffMember,
} from "./types";
import { WebBookingCta, WebBookingStepActions, type WebBookingFooterSummary } from "./WebBookingStepActions";

interface WebBookingSlotPanelProps {
  salonId: string;
  /** Durée totale de toutes les prestations : le créneau doit les couvrir. */
  durationMin: number;
  selectedOptionId: string | null;
  selectedSlot: SalonBookingTimeSlot | null;
  onSelectSlot: (slot: SalonBookingTimeSlot | null) => void;
  hasEmployees: boolean;
  staffOptions: WebBookingStaffMember[];
  assignmentMode: WebBookingAssignmentMode;
  onAssignmentModeChange: (mode: WebBookingAssignmentMode) => void;
  employeeId: string | undefined;
  onEmployeeIdChange: (id: string | undefined) => void;
  onContinue: () => void;
  /** Résumé de la sélection, avec lien « Modifier » vers l'étape prestation. */
  selectionTitle: string;
  selectionMeta: string;
  onEditSelection: () => void;
  summary: WebBookingFooterSummary | null;
  /** Bloc affiché sous le récapitulatif (produits à récupérer au salon). */
  extra?: React.ReactNode;
}

const DAY_STRIP_LENGTH = 5;

function localDateToISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseISODateToLocal(iso: string): Date | undefined {
  const parts = iso.split("-").map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return undefined;
  const [y, mo, d] = parts;
  return new Date(y, mo - 1, d);
}

const initialsOf = (s: WebBookingStaffMember) =>
  `${s.firstName?.[0] ?? ""}${s.lastName?.[0] ?? ""}`.toUpperCase() || "?";

/**
 * Étape créneau (maquette) : récapitulatif avec « Modifier », choix de la
 * professionnelle en avatars, bande de cinq jours + calendrier complet, grille
 * de créneaux sur trois colonnes.
 */
export function WebBookingSlotPanel({
  salonId,
  durationMin,
  selectedOptionId,
  selectedSlot,
  onSelectSlot,
  hasEmployees,
  staffOptions,
  assignmentMode,
  onAssignmentModeChange,
  employeeId,
  onEmployeeIdChange,
  onContinue,
  selectionTitle,
  selectionMeta,
  onEditSelection,
  summary,
  extra,
}: WebBookingSlotPanelProps) {
  const t = useTranslations("booking");
  const dateLocale = dateFnsLocale(useLocale());
  const today = useMemo(() => startOfDay(new Date()), []);
  const [date, setDate] = useState(() => localDateToISO(today));
  const [stripStart, setStripStart] = useState<Date>(today);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const selectedCalendarDate = useMemo(() => parseISODateToLocal(date), [date]);
  const stripDays = useMemo(
    () => Array.from({ length: DAY_STRIP_LENGTH }, (_, i) => addDays(stripStart, i)),
    [stripStart],
  );

  const availabilityEmployeeId = assignmentMode === "SPECIFIC_EMPLOYEE" ? employeeId : undefined;
  const availabilityAssignmentMode: WebBookingAssignmentMode =
    assignmentMode === "SPECIFIC_EMPLOYEE" ? "SPECIFIC_EMPLOYEE" : "FIRST_AVAILABLE";

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["web-booking-availability", salonId, date, durationMin, availabilityAssignmentMode, availabilityEmployeeId ?? ""],
    queryFn: async (): Promise<SalonBookingAvailabilityPayload | null> => {
      const res = await getSalonBookingAvailabilityApi(salonId, date, durationMin, {
        employeeId: availabilityEmployeeId,
        assignmentMode: availabilityAssignmentMode,
      });
      if (!res?.success || !res?.data) return null;
      return res.data as SalonBookingAvailabilityPayload;
    },
    enabled:
      !!salonId && !!date && durationMin > 0 && !!selectedOptionId && (assignmentMode === "FIRST_AVAILABLE" || !!employeeId),
    staleTime: 60_000,
  });

  const slots = useMemo(() => (data?.day?.timeSlots ?? []).filter((s) => s.available), [data]);
  const showSlotPro = hasEmployees && assignmentMode === "FIRST_AVAILABLE";

  const canContinue =
    !!selectedOptionId &&
    !!selectedSlot &&
    (assignmentMode === "FIRST_AVAILABLE" || (assignmentMode === "SPECIFIC_EMPLOYEE" && !!employeeId));

  const pickDate = (d: Date) => {
    setDate(localDateToISO(d));
    onSelectSlot(null);
  };

  const slotNote = isLoading || isFetching
    ? t("shared.loading")
    : isError || !data
      ? ""
      : slots.length === 0
        ? t("slot.none")
        : t("slot.count", { count: slots.length });

  if (!selectedOptionId) {
    return (
      <div className="px-5 py-5">
        <p className="rounded-xl border border-site-warning-border bg-site-warning-bg px-3 py-2 text-sm text-site-warning">
          {t("slot.chooseOptionFirst")}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-5 px-5 pb-5 pt-5">
        {/* Récapitulatif */}
        <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-site-border bg-site-surface-2 px-4 py-1">
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate font-semibold">{selectionTitle}</p>
            <p className="text-sm text-site-fg-2">{selectionMeta}</p>
          </div>
          <button
            type="button"
            onClick={onEditSelection}
            className="flex min-h-11 items-center text-sm font-semibold text-site-accent hover:underline"
          >
            {t("shared.edit")}
          </button>
        </div>

        {extra}

        {/* Professionnelle */}
        {hasEmployees && staffOptions.length > 0 && (
          <div role="radiogroup" aria-labelledby="wb-pro-title" className="flex flex-col gap-2.5">
            <p id="wb-pro-title" className="font-semibold">
              {t("slot.withWhom")}
            </p>
            <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1">
              <StaffChoice
                checked={assignmentMode === "FIRST_AVAILABLE"}
                initials="✓"
                name={t("slot.anyone")}
                onClick={() => {
                  onSelectSlot(null);
                  onAssignmentModeChange("FIRST_AVAILABLE");
                  onEmployeeIdChange(undefined);
                }}
              />
              {staffOptions.map((s) => (
                <StaffChoice
                  key={s.id}
                  checked={assignmentMode === "SPECIFIC_EMPLOYEE" && s.id === employeeId}
                  initials={initialsOf(s)}
                  name={`${s.firstName}${s.lastName ? ` ${s.lastName.charAt(0)}.` : ""}`}
                  onClick={() => {
                    onSelectSlot(null);
                    onAssignmentModeChange("SPECIFIC_EMPLOYEE");
                    onEmployeeIdChange(s.id);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Date */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold capitalize">
              {selectedCalendarDate
                ? format(selectedCalendarDate, t("formats.monthYear"), { locale: dateLocale })
                : t("slot.date")}
            </p>
            <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen} modal={false}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={t("slot.openCalendar")}
                  aria-expanded={datePickerOpen}
                  className="flex min-h-10 items-center gap-1.5 rounded-full border border-site-border-strong bg-site-bg px-3.5 text-sm font-semibold text-site-fg hover:bg-site-surface"
                >
                  <CalendarIcon className="size-4" />
                  {t("slot.calendar")}
                </button>
              </PopoverTrigger>
              <PopoverContent
                className="z-[120] w-auto rounded-2xl border-site-border bg-site-bg p-0 text-site-fg shadow-lg"
                align="end"
              >
                <Calendar
                  mode="single"
                  locale={dateLocale}
                  selected={selectedCalendarDate}
                  onSelect={(d) => {
                    if (!d) return;
                    pickDate(d);
                    setStripStart(startOfDay(d));
                    setDatePickerOpen(false);
                  }}
                  disabled={{ before: today }}
                  initialFocus
                  classNames={{
                    // Couleurs du thème du salon (shadcn utilise sinon les tokens du back-office, clairs).
                    head_cell: "w-9 rounded-md text-[0.8rem] font-normal text-site-muted",
                    nav_button:
                      "inline-flex size-7 items-center justify-center rounded-md border border-site-border-strong bg-transparent text-site-fg opacity-70 hover:bg-site-surface hover:opacity-100",
                    cell: "relative size-9 p-0 text-center text-sm focus-within:relative focus-within:z-20",
                    day: "inline-flex size-9 items-center justify-center rounded-md p-0 font-normal text-site-fg transition-colors hover:bg-site-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-accent aria-selected:opacity-100",
                    day_outside: "day-outside text-site-muted opacity-60",
                    day_disabled: "text-site-muted opacity-40 hover:bg-transparent",
                    day_selected:
                      "bg-site-accent text-site-on-accent hover:bg-site-accent hover:text-site-on-accent focus:bg-site-accent focus:text-site-on-accent",
                    day_today: "bg-site-accent-soft text-site-fg font-semibold aria-selected:bg-site-accent aria-selected:text-site-on-accent",
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${DAY_STRIP_LENGTH}, minmax(0, 1fr))` }}>
            {stripDays.map((d) => {
              const iso = localDateToISO(d);
              const active = iso === date;
              return (
                <button
                  key={iso}
                  type="button"
                  aria-pressed={active}
                  aria-label={format(d, t("formats.dayLong"), { locale: dateLocale })}
                  onClick={() => pickDate(d)}
                  className={cn(
                    "flex h-[68px] flex-col items-center justify-center gap-0.5 rounded-[14px] border transition-colors",
                    active
                      ? "border-site-accent bg-site-accent text-site-on-accent"
                      : "border-site-border-strong bg-site-bg text-site-fg hover:bg-site-surface",
                  )}
                >
                  <span className="text-xs capitalize">{format(d, "EEE", { locale: dateLocale }).replace(".", "")}</span>
                  <span className="text-lg font-semibold tabular-nums">{format(d, "d")}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Créneaux */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-semibold">{t("slot.slotsTitle")}</p>
            <p className="text-[13px] text-site-muted">{slotNote}</p>
          </div>
          {isLoading || isFetching ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-site-muted">
              <Loader2 className="size-4 animate-spin text-site-accent" />
              {t("slot.loadingAvailability")}
            </div>
          ) : isError || !data ? (
            <div className="flex flex-col items-start gap-2 py-2">
              <p className="text-sm text-site-danger">{t("slot.loadError")}</p>
              <button type="button" onClick={() => refetch()} className="text-sm font-semibold text-site-accent underline">
                {t("shared.retry")}
              </button>
            </div>
          ) : data.day?.hasHoliday ? (
            <p className="rounded-xl border border-site-warning-border bg-site-warning-bg px-3 py-2 text-sm text-site-warning">
              {data.day.holidayReason || t("slot.closedThatDay")}
            </p>
          ) : slots.length === 0 ? (
            <p className="py-2 text-sm text-site-muted">{t("slot.noSlotForDate")}</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {slots.map((slot) => {
                const selected = selectedSlot?.startDateTime === slot.startDateTime;
                return (
                  <button
                    key={slot.startDateTime}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectSlot(slot)}
                    className={cn(
                      "flex min-h-12 flex-col items-center justify-center rounded-xl border py-1 transition-colors",
                      selected
                        ? "border-site-accent bg-site-accent text-site-on-accent"
                        : "border-site-border-strong bg-site-bg text-site-fg hover:bg-site-surface",
                    )}
                  >
                    <span className="text-[15px] font-semibold leading-[1.2] tabular-nums">{slot.startTime}</span>
                    {showSlotPro && slot.suggestedEmployee?.firstName && (
                      <span className={cn("text-[11px] leading-[1.2]", selected ? "opacity-80" : "text-site-muted")}>
                        {slot.suggestedEmployee.firstName}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <WebBookingStepActions summary={summary}>
        <WebBookingCta type="button" disabled={!canContinue} onClick={onContinue}>
          {t("shared.continue")}
        </WebBookingCta>
      </WebBookingStepActions>
    </>
  );
}

function StaffChoice({
  checked,
  initials,
  name,
  onClick,
}: {
  checked: boolean;
  initials: string;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className="flex min-w-[64px] shrink-0 flex-col items-center gap-1 text-site-fg"
    >
      <span
        aria-hidden
        className={cn(
          "flex size-10 rounded-full border-2 p-0.5",
          checked ? "border-site-accent" : "border-transparent",
        )}
      >
        <span
          className={cn(
            "flex flex-1 items-center justify-center rounded-full font-site-display text-[11px] font-bold",
            checked ? "bg-site-accent text-site-on-accent" : "bg-site-surface text-site-fg",
          )}
        >
          {initials}
        </span>
      </span>
      <span className={cn("max-w-[72px] truncate text-center text-xs leading-[1.2]", checked && "font-semibold")}>{name}</span>
    </button>
  );
}
