"use client";

import { FormattedPhoneInput } from "@/components/ui/FormattedPhoneInput";
import { buildE164Phone, validatePhoneNumber } from "@/utils/phoneFormatter";
import { apiClientWithoutUserId } from "@/utils/axiosConfig";
import { AlertCircle, Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";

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
}

export function CompleteOAuthProfile({
  completion,
  initialFirstName = "",
  initialLastName = "",
  onDone,
}: CompleteOAuthProfileProps) {
  const t = useTranslations("auth.social.complete");
  const tFields = useTranslations("auth.fields");
  const { update } = useSession();
  const missing = new Set(completion.missingFields);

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
    if (!validatePhoneNumber(phone, dialCode)) {
      setError(t("errors.phone"));
      return;
    }
    const e164 = buildE164Phone(dialCode, phone);
    if (!e164) {
      setError(t("errors.phone"));
      return;
    }

    setSaving(true);
    try {
      const { data } = await apiClientWithoutUserId.post("/auth/complete-oauth-registration", {
        tempToken: completion.tempToken,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: e164,
        countryCode: dialCode,
      });
      await update({
        profileCompleted: true,
        token: data?.token,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: e164,
      });
      onDone();
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      setError(status === 401 || status === 404 ? t("errors.expired") : t("errors.generic"));
      setSaving(false);
    }
  };

  const handleSkip = () => {
    if (window.confirm(t("skipConfirm"))) onDone();
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-[15px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h3 className="text-base font-semibold text-gray-900">{t("title")}</h3>
        <p className="mt-1 text-sm text-gray-600">{t("description")}</p>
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
        />
        <p className="text-xs text-gray-500">{t("phoneHint")}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={saving}
          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {t("submit")}
        </button>
        <button
          type="button"
          onClick={handleSkip}
          disabled={saving}
          className="h-11 rounded-full px-4 text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-60"
        >
          {t("skip")}
        </button>
      </div>
    </form>
  );
}
