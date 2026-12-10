"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetPlatformConfig } from "@/app/data/hooks";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AddressData,
  GoogleAddressAutocomplete,
} from "@/components/ui/GoogleAddressAutocomplete";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { zodResolver } from "@hookform/resolvers/zod";
import { intlLocale } from "@/i18n/format";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { DAYS, SALON_TYPES, TIMEZONES } from "@/utils/constants";

type SalonFormTranslator = ReturnType<typeof useTranslations<"proSalon">>;

/** Nom du jour dans la langue de la page, avec majuscule (« Lundi », « Monday »). */
function weekdayLabel(index: number, locale: string) {
  // 1er janvier 2024 = un lundi.
  const name = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2024, 0, 1 + index)));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const OPENING_HOUR_KEYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

type OpeningHourKey = (typeof OPENING_HOUR_KEYS)[number];

/** Un jour est « ouvert » seulement si open et close sont des chaînes non vides (API peut envoyer {}, "", null). */
function normalizeDaySlot(
  day: unknown,
): { open: string; close: string } | null {
  if (day == null) {
    return null;
  }
  if (typeof day !== "object") {
    return null;
  }
  const o = day as { open?: unknown; close?: unknown };
  const open = String(o.open ?? "").trim();
  const close = String(o.close ?? "").trim();
  if (!open || !close) {
    return null;
  }
  return { open, close };
}

function normalizeOpeningHoursFromApi(
  raw: unknown,
): Record<OpeningHourKey, { open: string; close: string } | null> {
  const src =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const result = {} as Record<
    OpeningHourKey,
    { open: string; close: string } | null
  >;
  for (const key of OPENING_HOUR_KEYS) {
    result[key] = normalizeDaySlot(src[key]);
  }
  return result;
}

function isDayScheduleEnabled(dayValue: unknown): boolean {
  return normalizeDaySlot(dayValue) !== null;
}

const emptyOpeningHours = (): Record<
  OpeningHourKey,
  { open: string; close: string } | null
> => ({
  monday: null,
  tuesday: null,
  wednesday: null,
  thursday: null,
  friday: null,
  saturday: null,
  sunday: null,
});

const openingHoursDaySchema = z
  .object({
    open: z.string(),
    close: z.string(),
  })
  .nullable()
  .optional();

/** Bornes du pourcentage d'acompte (miroir du serveur, depositCollectionUtils). */
const DEPOSIT_PERCENT_MIN = 5;
const DEPOSIT_PERCENT_MAX = 50;
const DEPOSIT_PERCENT_PRESETS = [10, 15, 20, 25, 30, 50];

/** Bornes de la politique d'annulation (miroir du serveur, cancellationPolicyUtils). */
const CANCELLATION_NOTICE_HOURS_MAX = 168;
const CANCELLATION_NOTICE_PRESETS = [12, 24, 48, 72];
const CANCELLATION_REFUND_PRESETS = [0, 25, 50, 100];

/** Schéma du formulaire ; `t` traduit les messages de validation (namespace proSalon). */
const buildSalonFormSchema = (t: SalonFormTranslator) =>
  z.object({
  name: z.string().min(1, t("salonForm.validation.nameRequired")),
  description: z.string().optional(),
  phone: z.string().min(1, t("salonForm.validation.phoneRequired")),
  email: z.string().email(t("salonForm.validation.emailInvalid")),
  website: z.string().url(t("salonForm.validation.urlInvalid")).optional().or(z.literal("")),
  salonTypes: z
    .array(z.string())
    .min(1, t("salonForm.validation.salonTypesRequired")),
  // "auto" (ou vide) ⇒ le serveur déduit le fuseau depuis l'adresse (geo-tz)
  timezone: z.string().optional(),
  offersHomeService: z.boolean().default(false),
  // Adresse complète publique (défaut). Désactivé : ville et code postal seulement,
  // adresse complète après réservation (docs/SALON_ADDRESS_PRIVACY.md côté serveur).
  showFullAddress: z.boolean().default(true),
  // Collecte d'acompte (docs/DEPOSIT_COLLECTION.md). Pourcentage en pourcent (5–50), "" = taux plateforme.
  depositEnabled: z.boolean().default(false),
  depositPercentage: z
    .string()
    .optional()
    .refine(
      (v) => {
        if (v === undefined || v === "") return true;
        const n = Number(v);
        return (
          Number.isFinite(n) && n >= DEPOSIT_PERCENT_MIN && n <= DEPOSIT_PERCENT_MAX
        );
      },
      {
        message: t("salonForm.validation.depositRange", {
          min: DEPOSIT_PERCENT_MIN,
          max: DEPOSIT_PERCENT_MAX,
        }),
      }
    ),
  // Politique d'annulation (kori-server docs/CANCELLATION_POLICY.md) : délai en heures et part de
  // l'acompte remboursée après ce délai. Désactivée = règle Kori (les deux champs envoyés à null).
  cancellationPolicyEnabled: z.boolean().default(false),
  cancellationNoticeHours: z
    .string()
    .optional()
    .refine(
      (v) => {
        if (v === undefined || v === "") return true;
        const n = Number(v);
        return Number.isInteger(n) && n >= 1 && n <= CANCELLATION_NOTICE_HOURS_MAX;
      },
      {
        message: t("salonForm.validation.noticeRange", {
          max: CANCELLATION_NOTICE_HOURS_MAX,
        }),
      }
    ),
  cancellationLateRefundPercent: z
    .string()
    .optional()
    .refine(
      (v) => {
        if (v === undefined || v === "") return true;
        const n = Number(v);
        return Number.isInteger(n) && n >= 0 && n <= 100;
      },
      { message: t("salonForm.validation.refundRange") }
    ),
  isActive: z.boolean().default(true),
  isVerified: z.boolean().default(false),
  address: z.object({
    street: z.string().min(1, t("salonForm.validation.streetRequired")),
    city: z.string().min(1, t("salonForm.validation.cityRequired")),
    postalCode: z.string().optional(),
    province: z.string().optional(),
    country: z.string().min(1, t("salonForm.validation.countryRequired")),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
  }),
  // Pré-normalise les créneaux (RHF peut fusionner parent null + sous-champs vides → objets invalides).
  openingHours: z.preprocess(
    (val) => normalizeOpeningHoursFromApi(val),
    z.object({
      monday: openingHoursDaySchema,
      tuesday: openingHoursDaySchema,
      wednesday: openingHoursDaySchema,
      thursday: openingHoursDaySchema,
      friday: openingHoursDaySchema,
      saturday: openingHoursDaySchema,
      sunday: openingHoursDaySchema,
    }),
  ),
});

export type SalonFormValues = z.infer<ReturnType<typeof buildSalonFormSchema>>;

interface SalonFormProps {
  salon?: any;
  onSubmit: (values: SalonFormValues) => void;
  isSubmitting?: boolean;
}

export function SalonForm({
  salon,
  onSubmit,
  isSubmitting = false,
}: SalonFormProps) {
  const t = useTranslations("proSalon");
  const locale = useLocale();
  const salonFormSchema = useMemo(() => buildSalonFormSchema(t), [t]);
  const { data: platformConfigData } = useGetPlatformConfig();
  const platformDepositPercent = Math.round(
    ((platformConfigData?.data?.depositPercentage ??
      platformConfigData?.depositPercentage ??
      0.15) as number) * 100
  );

  const form = useForm<SalonFormValues>({
    resolver: zodResolver(salonFormSchema),
    defaultValues: {
      name: "",
      description: "",
      phone: "",
      email: "",
      website: "",
      salonTypes: [],
      timezone: "auto",
      offersHomeService: false,
      showFullAddress: true,
      depositEnabled: false,
      depositPercentage: "",
      cancellationPolicyEnabled: false,
      cancellationNoticeHours: "24",
      cancellationLateRefundPercent: "0",
      isActive: true,
      isVerified: false,
      address: {
        street: "",
        city: "",
        postalCode: "",
        province: "",
        country: "Canada",
        latitude: undefined,
        longitude: undefined,
      },
      openingHours: emptyOpeningHours(),
    },
  });

  // Valeurs dérivées pour l'affichage de la carte « Acompte ».
  const depositEnabled = form.watch("depositEnabled");
  const depositPercentageInput = form.watch("depositPercentage");
  const usesPlatformRate =
    !depositPercentageInput || depositPercentageInput.trim() === "";
  const parsedDepositPercent = Number(depositPercentageInput);
  const effectiveDepositPercent =
    !usesPlatformRate && Number.isFinite(parsedDepositPercent)
      ? Math.round(parsedDepositPercent)
      : platformDepositPercent;

  const cancellationPolicyEnabled = form.watch("cancellationPolicyEnabled");
  const cancellationNoticeInput = form.watch("cancellationNoticeHours");
  const cancellationRefundInput = form.watch("cancellationLateRefundPercent");

  useEffect(() => {
    if (!salon?.id) {
      return;
    }
    form.reset({
      name: salon.name || "",
      description: salon.description || "",
      phone: salon.phone || "",
      email: salon.email || "",
      website: salon.website || "",
      salonTypes: salon.salonTypes || [],
      // Par défaut "auto" : le fuseau est re-déduit de l'adresse à l'enregistrement
      timezone: "auto",
      offersHomeService: salon.offersHomeService || false,
      showFullAddress: salon.showFullAddress !== false,
      depositEnabled: salon.depositEnabled || false,
      depositPercentage:
        salon.depositPercentage != null
          ? String(Math.round(salon.depositPercentage * 100))
          : "",
      cancellationPolicyEnabled:
        salon.cancellationNoticeHours != null &&
        salon.cancellationLateRefundPercent != null,
      cancellationNoticeHours:
        salon.cancellationNoticeHours != null
          ? String(salon.cancellationNoticeHours)
          : "24",
      cancellationLateRefundPercent:
        salon.cancellationLateRefundPercent != null
          ? String(salon.cancellationLateRefundPercent)
          : "0",
      isActive: salon.isActive !== undefined ? salon.isActive : true,
      isVerified: salon.isVerified !== undefined ? salon.isVerified : false,
      address: {
        street: salon.address?.street || "",
        city: salon.address?.city || "",
        postalCode: salon.address?.postalCode || "",
        province: salon.address?.province || "",
        country: salon.address?.country || "Canada",
        latitude: salon.address?.latitude ?? undefined,
        longitude: salon.address?.longitude ?? undefined,
      },
      openingHours: normalizeOpeningHoursFromApi(salon.openingHours),
    });
    // Reset uniquement au changement de salon (`id`). Ne pas lister `salon.*` : évite un reset à chaque re-fetch React Query.
    // `form` est inclus pour une closure correcte avec react-hook-form (référence stable).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: pas de reset sur chaque nouvelle référence `salon`
  }, [salon?.id, form]);

  const handleSubmit = async (values: SalonFormValues) => {
    // Nettoyer les valeurs
    const submitData: any = {
      ...values,
      website: values.website || undefined,
      description: values.description || undefined,
      // "auto" ⇒ chaîne vide : le serveur déduit le fuseau depuis l'adresse (geo-tz)
      timezone: values.timezone === "auto" ? "" : values.timezone,
      // Fraction côté serveur ; null = revenir au taux plateforme.
      depositPercentage:
        values.depositPercentage && values.depositPercentage !== ""
          ? Number(values.depositPercentage) / 100
          : null,
      // Politique d'annulation : les deux valeurs ensemble, ou les deux à null (règle Kori).
      cancellationNoticeHours:
        values.cancellationPolicyEnabled && values.cancellationNoticeHours
          ? Number(values.cancellationNoticeHours)
          : null,
      cancellationLateRefundPercent:
        values.cancellationPolicyEnabled && values.cancellationLateRefundPercent !== ""
          ? Number(values.cancellationLateRefundPercent ?? 0)
          : null,
      address: {
        ...values.address,
        province: values.address.province || undefined,
      },
      openingHours: Object.fromEntries(
        Object.entries(values.openingHours).map(([key, value]) => [
          key,
          normalizeDaySlot(value),
        ]),
      ),
    };

    delete submitData.cancellationPolicyEnabled;

    onSubmit(submitData);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {/* Informations générales */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.general.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("salonForm.general.name")}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={t("salonForm.general.namePlaceholder")} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("salonForm.general.description")}</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder={t("salonForm.general.descriptionPlaceholder")}
                      rows={4}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.general.phone")}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="+1 (514) 123-4567" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.general.email")}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="salon@example.com"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("salonForm.general.website")}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      type="url"
                      placeholder="https://www.example.com"
                    />
                  </FormControl>
                  <FormDescription>
                    {t("salonForm.general.websiteHint")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="salonTypes"
              render={() => (
                <FormItem>
                  <div className="mb-4">
                    <FormLabel className="text-base">
                      {t("salonForm.general.salonTypes")}
                    </FormLabel>
                    <FormDescription>
                      {t("salonForm.general.salonTypesHint")}
                    </FormDescription>
                  </div>
                  {SALON_TYPES.map((type) => (
                    <FormField
                      key={type.value}
                      control={form.control}
                      name="salonTypes"
                      render={({ field }) => {
                        return (
                          <FormItem
                            key={type.value}
                            className="flex flex-row items-start space-x-3 space-y-0"
                          >
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(type.value)}
                                onChange={(checked: boolean) => {
                                  return checked
                                    ? field.onChange([
                                        ...field.value,
                                        type.value,
                                      ])
                                    : field.onChange(
                                        field.value?.filter(
                                          (value: string) =>
                                            value !== type.value,
                                        ),
                                      );
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal">
                              {t(`salonTypes.${type.value}`)}
                            </FormLabel>
                          </FormItem>
                        );
                      }}
                    />
                  ))}
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Adresse */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.address.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Recherche d'adresse (Google Places) : capture les coordonnées GPS
                pour déterminer automatiquement le bon fuseau horaire côté serveur. */}
            <GoogleAddressAutocomplete
              id="salon-address-search"
              label={t("salonForm.address.search")}
              placeholder={t("salonForm.address.searchPlaceholder")}
              value={form.watch("address.street")}
              onAddressSelect={(addr: AddressData) => {
                form.setValue("address.street", addr.street, {
                  shouldValidate: true,
                });
                form.setValue("address.city", addr.city, {
                  shouldValidate: true,
                });
                form.setValue("address.postalCode", addr.postalCode);
                form.setValue("address.country", addr.country, {
                  shouldValidate: true,
                });
                form.setValue("address.latitude", addr.latitude);
                form.setValue("address.longitude", addr.longitude);
              }}
            />
            <FormDescription>
              {t("salonForm.address.searchHint")}
            </FormDescription>

            <FormField
              control={form.control}
              name="address.street"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("salonForm.address.street")}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={t("salonForm.address.streetPlaceholder")} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="address.city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.address.city")}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder={t("salonForm.address.cityPlaceholder")} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address.postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.address.postalCode")}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="H1A 1A1" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Coordonnées géographiques (lecture seule, issues de la recherche) */}
            {form.watch("address.latitude") != null &&
              form.watch("address.longitude") != null && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormItem>
                    <FormLabel>{t("salonForm.address.latitude")}</FormLabel>
                    <FormControl>
                      <Input
                        value={form.watch("address.latitude") ?? ""}
                        disabled
                        className="bg-gray-50"
                      />
                    </FormControl>
                  </FormItem>
                  <FormItem>
                    <FormLabel>{t("salonForm.address.longitude")}</FormLabel>
                    <FormControl>
                      <Input
                        value={form.watch("address.longitude") ?? ""}
                        disabled
                        className="bg-gray-50"
                      />
                    </FormControl>
                  </FormItem>
                </div>
              )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="address.province"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.address.province")}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder={t("salonForm.address.provincePlaceholder")} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address.country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("salonForm.address.country")}</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder={t("salonForm.address.countryPlaceholder")} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="showFullAddress"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      {t("salonForm.address.showFull")}
                    </FormLabel>
                    <FormDescription>
                      {field.value
                        ? t("salonForm.address.showFullOn")
                        : t("salonForm.address.showFullOff")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onChange={(checked: boolean) => field.onChange(checked)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Horaires d'ouverture */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.openingHours.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {DAYS.map((day, dayIndex) => {
              const dayValue = form.watch(`openingHours.${day.key}` as any);
              const isEnabled = isDayScheduleEnabled(dayValue);

              return (
                <div key={day.key} className="flex items-center gap-4">
                  <div className="w-24">
                    <label className="text-sm font-medium">
                      {weekdayLabel(dayIndex, locale)}
                    </label>
                  </div>
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <FormField
                      control={form.control}
                      name={`openingHours.${day.key}.open` as any}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="time"
                              placeholder="09:00"
                              disabled={!isEnabled}
                              value={field.value || ""}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`openingHours.${day.key}.close` as any}
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="time"
                              placeholder="18:00"
                              disabled={!isEnabled}
                              value={field.value || ""}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name={`openingHours.${day.key}` as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={isEnabled}
                            onChange={(checked: boolean) => {
                              if (checked) {
                                field.onChange({
                                  open: "09:00",
                                  close: "18:00",
                                });
                              } else {
                                field.onChange(null);
                              }
                            }}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Options */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.options.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("salonForm.options.timezone")}</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={t("salonForm.options.timezoneAuto")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="auto">
                        {t("salonForm.options.timezoneAuto")}
                      </SelectItem>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {salon?.timezone
                      ? t("salonForm.options.timezoneHintCurrent", {
                          timezone: salon.timezone,
                        })
                      : t("salonForm.options.timezoneHint")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-4">
              <FormField
                control={form.control}
                name="offersHomeService"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">
                        {t("salonForm.options.homeService")}
                      </FormLabel>
                      <FormDescription>
                        {t("salonForm.options.homeServiceHint")}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onChange={(checked: boolean) => field.onChange(checked)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">
                        {t("salonForm.options.active")}
                      </FormLabel>
                      <FormDescription>
                        {t("salonForm.options.activeHint")}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onChange={(checked: boolean) => field.onChange(checked)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isVerified"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">
                        {t("salonForm.options.verified")}
                      </FormLabel>
                      <FormDescription>
                        {t("salonForm.options.verifiedHint")}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onChange={(checked: boolean) => field.onChange(checked)}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Acompte : carte dédiée pour rendre le pourcentage lisible d'un coup d'œil */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.deposit.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="depositEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      {t("salonForm.deposit.enabled")}
                    </FormLabel>
                    <FormDescription>
                      {t("salonForm.deposit.enabledHint")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onChange={(checked: boolean) => field.onChange(checked)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {depositEnabled ? (
              <FormField
                control={form.control}
                name="depositPercentage"
                render={({ field }) => (
                  <FormItem className="rounded-lg border p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <FormLabel className="text-base">
                          {t("salonForm.deposit.percentage")}
                        </FormLabel>
                        <FormDescription>
                          {t("salonForm.deposit.percentageHint", {
                            min: DEPOSIT_PERCENT_MIN,
                            max: DEPOSIT_PERCENT_MAX,
                          })}
                        </FormDescription>
                      </div>
                      <div className="text-right">
                        <p className="text-4xl font-bold leading-none text-primary">
                          {effectiveDepositPercent} %
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {usesPlatformRate
                            ? t("salonForm.deposit.platformRate")
                            : t("salonForm.deposit.salonRate")}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {DEPOSIT_PERCENT_PRESETS.map((preset) => {
                        const selected = String(preset) === (field.value ?? "");
                        return (
                          <Button
                            key={preset}
                            type="button"
                            size="sm"
                            variant={selected ? "default" : "outline"}
                            onClick={() => field.onChange(String(preset))}
                          >
                            {preset} %
                          </Button>
                        );
                      })}
                      <Button
                        type="button"
                        size="sm"
                        variant={usesPlatformRate ? "default" : "ghost"}
                        onClick={() => field.onChange("")}
                      >
                        {t("salonForm.deposit.default", {
                          percent: platformDepositPercent,
                        })}
                      </Button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={DEPOSIT_PERCENT_MIN}
                            max={DEPOSIT_PERCENT_MAX}
                            step={1}
                            placeholder={String(platformDepositPercent)}
                            className="w-28 text-lg font-semibold"
                            {...field}
                            value={field.value ?? ""}
                          />
                          <span className="text-base text-muted-foreground">%</span>
                        </div>
                      </FormControl>
                      <p className="text-sm text-muted-foreground">
                        {t("salonForm.deposit.customHint")}
                      </p>
                    </div>

                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <p className="text-sm text-muted-foreground px-1">
                {t("salonForm.deposit.disabled")}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Politique d'annulation : délai et part de l'acompte remboursée (docs/CANCELLATION_POLICY.md) */}
        <Card>
          <CardHeader>
            <CardTitle>{t("salonForm.cancellation.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="cancellationPolicyEnabled"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">
                      {t("salonForm.cancellation.custom")}
                    </FormLabel>
                    <FormDescription>
                      {t("salonForm.cancellation.customHint")}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onChange={(checked: boolean) => field.onChange(checked)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {cancellationPolicyEnabled ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="cancellationNoticeHours"
                  render={({ field }) => (
                    <FormItem className="rounded-lg border p-4 space-y-3">
                      <div>
                        <FormLabel className="text-base">
                          {t("salonForm.cancellation.notice")}
                        </FormLabel>
                        <FormDescription>
                          {t("salonForm.cancellation.noticeHint")}
                        </FormDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {CANCELLATION_NOTICE_PRESETS.map((preset) => (
                          <Button
                            key={preset}
                            type="button"
                            size="sm"
                            variant={String(preset) === (field.value ?? "") ? "default" : "outline"}
                            onClick={() => field.onChange(String(preset))}
                          >
                            {preset >= 48
                              ? t("salonForm.cancellation.presetDays", { days: preset / 24 })
                              : t("salonForm.cancellation.presetHours", { hours: preset })}
                          </Button>
                        ))}
                      </div>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={CANCELLATION_NOTICE_HOURS_MAX}
                            step={1}
                            className="w-28 text-lg font-semibold"
                            {...field}
                            value={field.value ?? ""}
                          />
                          <span className="text-base text-muted-foreground">
                            {t("salonForm.cancellation.hoursUnit")}
                          </span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cancellationLateRefundPercent"
                  render={({ field }) => (
                    <FormItem className="rounded-lg border p-4 space-y-3">
                      <div>
                        <FormLabel className="text-base">
                          {t("salonForm.cancellation.lateRefund")}
                        </FormLabel>
                        <FormDescription>
                          {t("salonForm.cancellation.lateRefundHint")}
                        </FormDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {CANCELLATION_REFUND_PRESETS.map((preset) => (
                          <Button
                            key={preset}
                            type="button"
                            size="sm"
                            variant={String(preset) === (field.value ?? "") ? "default" : "outline"}
                            onClick={() => field.onChange(String(preset))}
                          >
                            {preset} %
                          </Button>
                        ))}
                      </div>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={100}
                            step={1}
                            className="w-28 text-lg font-semibold"
                            {...field}
                            value={field.value ?? ""}
                          />
                          <span className="text-base text-muted-foreground">%</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <p className="text-sm text-muted-foreground md:col-span-2 px-1">
                  {t("salonForm.cancellation.previewLabel")}{" "}
                  <span className="text-foreground">
                    {t("salonForm.cancellation.preview", {
                      hours: cancellationNoticeInput || "…",
                      refund:
                        Number(cancellationRefundInput) >= 100
                          ? t("salonForm.cancellation.refundFull")
                          : Number(cancellationRefundInput) > 0
                            ? t("salonForm.cancellation.refundPartial", {
                                percent: cancellationRefundInput ?? "",
                              })
                            : t("salonForm.cancellation.refundNone"),
                    })}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground px-1">
                {t("salonForm.cancellation.koriRule")}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? t("salonForm.submitting")
              : salon
                ? t("salonForm.update")
                : t("salonForm.create")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
