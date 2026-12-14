"use client";

import { FormattedPhoneInput } from "@/components/ui/FormattedPhoneInput";
import { buildE164Phone, validatePhoneNumber } from "@/utils/phoneFormatter";
import { requestWrapper } from "@/config/requestsConfig";
import { apiClientWithoutUserId } from "@/utils/axiosConfig";
import { AlertCircle, Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

export { isTemporaryPhone, missingBookingProfileFields } from "./bookingProfile";

/**
 * Complétion du profil après une première connexion Google / Apple, comme l'écran
 * `auth/complete-profile` de l'app : Google ou Apple ne donnent jamais le téléphone,
 * et parfois pas le nom de famille. Le serveur signale ces manques
 * (`profileCompletion.missingFields`) avec un jeton temporaire ; on envoie les
 * valeurs à POST /auth/complete-oauth-registration, puis on met la session à jour.
 */
export interface ProfileCompletion {
  missingFields: string[];
  tempToken?: string;
}

/** Champs que ce formulaire sait compléter (un pro sans salon passe par /inscription). */
const CLIENT_FIELDS = ["firstName", "lastName", "phone"];
export function needsClientCompletion(completion: ProfileCompletion | undefined): boolean {
  return Boolean(
    completion?.tempToken && completion.missingFields.some((field) => CLIENT_FIELDS.includes(field))
  );
}

interface CompleteOAuthProfileProps {
  completion: ProfileCompletion;
  initialFirstName?: string;
  initialLastName?: string;
  onDone: () => void;
  /**
   * `oauth` (défaut) : juste après la connexion, avec le jeton temporaire ; « Plus tard » possible.
   * `booking` : au moment de payer, l'utilisateur est connecté (PUT /user/profile) et les
   * champs sont obligatoires : le second bouton annule au lieu de passer.
   */
  mode?: "oauth" | "booking";
  onCancel?: () => void;
  /**
   * `kori` (défaut) : couleurs korí, page /auth/signin.
   * `site` : couleurs du salon (`--site-*`), dans le parcours ou une fenêtre de la page salon,
   * qui peut être en thème sombre.
   */
  tone?: "kori" | "site";
}

const TONES = {
  kori: {
    title: "text-gray-900",
    text: "text-gray-600",
    hint: "text-gray-500",
    input:
      "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-[15px] text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60",
    select: undefined as string | undefined,
    error: "border-red-100 bg-red-50 text-red-700",
    submit: "bg-primary text-white",
    skip: "text-gray-600 hover:text-gray-900",
  },
  site: {
    title: "text-site-fg",
    text: "text-site-fg-2",
    hint: "text-site-muted",
    input:
      "h-11 w-full rounded-xl border border-site-border-strong bg-site-bg px-3.5 text-[15px] text-site-fg placeholder:text-site-muted focus:border-site-accent focus:outline-none focus:ring-2 focus:ring-site-accent/20 disabled:opacity-60",
    select:
      "h-11 w-[6.75rem] rounded-xl border border-site-border-strong bg-site-bg pl-3.5 text-[15px] text-site-fg focus:border-site-accent focus:outline-none focus:ring-2 focus:ring-site-accent/20 disabled:cursor-not-allowed disabled:opacity-60",
    error: "border-site-danger-border bg-site-danger-bg text-site-danger",
    submit: "bg-site-accent text-site-on-accent",
    skip: "text-site-fg-2 hover:text-site-fg",
  },
};

export function CompleteOAuthProfile({
  completion,
  initialFirstName = "",
  initialLastName = "",
  onDone,
  mode = "oauth",
  onCancel,
  tone = "kori",
}: CompleteOAuthProfileProps) {
  const c = TONES[tone];
  const t = useTranslations("auth.social.complete");
  const tFields = useTranslations("auth.fields");
  const { update } = useSession();
  const missing = new Set(completion.missingFields);
  const isBooking = mode === "booking";
  // Au paiement, un vrai numéro déjà enregistré n'est pas redemandé.
  const askPhone = !isBooking || missing.has("phone");

  const [firstName, setFirstName] = useState(missing.has("firstName") ? "" : initialFirstName);
  const [lastName, setLastName] = useState(missing.has("lastName") ? "" : initialLastName);
  const [phone, setPhone] = useState("");
  const [dialCode, setDialCode] = useState("+1");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError(t("errors.names"));
      return;
    }
    let e164: string | undefined;
    if (askPhone) {
      e164 = validatePhoneNumber(phone, dialCode) ? buildE164Phone(dialCode, phone) : undefined;
      if (!e164) {
        setError(t("errors.phone"));
        return;
      }
    }

    setSaving(true);
    try {
      let token: string | undefined;
      if (isBooking) {
        await requestWrapper.put("/user/profile", {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          ...(e164 ? { phone: e164, indicatif: dialCode } : {}),
        });
      } else {
        const { data } = await apiClientWithoutUserId.post("/auth/complete-oauth-registration", {
          tempToken: completion.tempToken,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phone: e164,
          countryCode: dialCode,
        });
        token = data?.token;
      }
      await update({
        profileCompleted: true,
        token,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(e164 ? { phone: e164 } : {}),
      });
      onDone();
    } catch (err: unknown) {
      const response = (err as { response?: { status?: number; data?: { errorCode?: string } } })?.response;
      const status = response?.status;
      if (response?.data?.errorCode === "PHONE_ALREADY_EXISTS") setError(t("errors.phoneTaken"));
      else if (status === 401 || status === 404) setError(t(isBooking ? "errors.sessionExpired" : "errors.expired"));
      else setError(t("errors.generic"));
      setSaving(false);
    }
  };

  const handleSkip = () => {
    if (isBooking) onCancel?.();
    else if (window.confirm(t("skipConfirm"))) onDone();
  };

  const inputClass = c.input;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h3 className={`text-base font-semibold ${c.title}`}>{t(isBooking ? "bookingTitle" : "title")}</h3>
        <p className={`mt-1 text-sm ${c.text}`}>{t(isBooking ? "bookingDescription" : "description")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="oauth-first-name" className="text-sm font-medium">
            {tFields("firstNameRequired")}
          </label>
          <input
            id="oauth-first-name"
            className={inputClass}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder={tFields("firstNamePlaceholder")}
            autoComplete="given-name"
            disabled={saving}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="oauth-last-name" className="text-sm font-medium">
            {tFields("lastNameRequired")}
          </label>
          <input
            id="oauth-last-name"
            className={inputClass}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder={tFields("lastNamePlaceholder")}
            autoComplete="family-name"
            disabled={saving}
            required
          />
        </div>
      </div>

{askPhone && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="oauth-phone" className="text-sm font-medium">
            {tFields("phoneRequired")}
          </label>
          <FormattedPhoneInput
            id="oauth-phone"
            value={phone}
            countryCode={dialCode}
            onPhoneChange={setPhone}
            onCountryCodeChange={(code) => setDialCode(code)}
            disabled={saving}
            required
            {...(c.select
              ? { selectClassName: c.select, inputClassName: `${c.input} shadow-none md:text-[15px]` }
              : {})}
          />
          <p className={`text-xs ${c.hint}`}>{t("phoneHint")}</p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${c.error}`}
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={saving}
          className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium transition-opacity hover:opacity-90 disabled:opacity-60 ${c.submit}`}
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {t(isBooking ? "bookingSubmit" : "submit")}
        </button>
        <button
          type="button"
          onClick={handleSkip}
          disabled={saving}
          className={`h-11 rounded-full px-4 text-sm font-medium disabled:opacity-60 ${c.skip}`}
        >
          {t(isBooking ? "cancel" : "skip")}
        </button>
      </div>
    </form>
  );
}
