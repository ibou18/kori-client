"use client";

import { GenericModal } from "@/app/components/GenericModal";
import { useCreateManualProspect } from "@/app/data/hooks";
import type { ManualProspectResult } from "@/app/data/services";
import { Button } from "@/components/ui/button";
import { FormattedPhoneInput } from "@/components/ui/FormattedPhoneInput";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Info, UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Ajout d'un prospect à la main (salon visité, rencontré). Envoie tout de suite
 * le premier courriel de relance (J0), le même qu'un lead Meta
 * (kori-server docs/PROSPECTS_META.md, « Ajout d'un prospect à la main »).
 */

const EMPTY = {
  firstName: "",
  lastName: "",
  businessName: "",
  email: "",
  phone: "",
  city: "",
  note: "",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ManualProspectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("admin.manualProspect");
  const locale = useLocale();
  const [form, setForm] = useState(EMPTY);
  const [indicatif, setIndicatif] = useState("+1");
  const [countryIso, setCountryIso] = useState("CA");
  const [language, setLanguage] = useState<string>(locale === "en" ? "en" : "fr");
  const [sendNow, setSendNow] = useState(true);
  const [result, setResult] = useState<ManualProspectResult | null>(null);
  const create = useCreateManualProspect();

  const set = (key: keyof typeof EMPTY) => (value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const emailInvalid = form.email.trim() !== "" && !EMAIL_RE.test(form.email.trim());
  const canSubmit =
    form.firstName.trim() !== "" && EMAIL_RE.test(form.email.trim()) && !create.isPending;

  const reset = () => {
    setForm(EMPTY);
    setSendNow(true);
    setResult(null);
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const submit = async () => {
    if (!canSubmit) return;
    try {
      const res = await create.mutateAsync({
        ...form,
        phone: form.phone.trim(),
        indicatif,
        language,
        sendNow,
      });
      setResult(res);
    } catch {
      // Le hook affiche déjà l'erreur.
    }
  };

  /** Phrase de résultat : envoi fait, échoué, ou pourquoi il n'est pas parti. */
  const resultMessage = (r: ManualProspectResult): { tone: "ok" | "warn"; text: string } => {
    const name = `${r.prospect.firstName} ${r.prospect.lastName ?? ""}`.trim();
    const saved = r.outcome === "created" ? t("result.created", { name }) : t("result.merged", { name });
    if (r.email === "sent") return { tone: "ok", text: `${saved} ${t("result.emailSent", { email: r.prospect.email })}` };
    if (r.email === "failed") return { tone: "warn", text: `${saved} ${t("result.emailFailed")}` };
    if (r.nurtureBlockedReason) return { tone: "warn", text: `${saved} ${t(`result.blocked.${r.nurtureBlockedReason}`)}` };
    if (r.outcome === "converted") return { tone: "warn", text: `${saved} ${t("result.blocked.CONVERTED")}` };
    return { tone: "ok", text: `${saved} ${t("result.noEmail")}` };
  };

  return (
    <GenericModal
      open={open}
      onOpenChange={close}
      title={t("title")}
      description={t("description")}
      size="lg"
    >
      {result ? (
        <div className="space-y-5">
          {(() => {
            const msg = resultMessage(result);
            return (
              <div
                className={
                  msg.tone === "ok"
                    ? "flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                    : "flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                }
              >
                {msg.tone === "ok" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <p>{msg.text}</p>
              </div>
            );
          })()}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => close(false)}>
              {t("close")}
            </Button>
            <Button onClick={reset}>
              <UserPlus className="mr-2 h-4 w-4" />
              {t("addAnother")}
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mp-first">{t("firstName")} *</Label>
              <Input
                id="mp-first"
                value={form.firstName}
                onChange={(e) => set("firstName")(e.target.value)}
                autoCapitalize="words"
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mp-last">{t("lastName")}</Label>
              <Input
                id="mp-last"
                value={form.lastName}
                onChange={(e) => set("lastName")(e.target.value)}
                autoCapitalize="words"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mp-business">{t("businessName")}</Label>
              <Input
                id="mp-business"
                value={form.businessName}
                onChange={(e) => set("businessName")(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mp-city">{t("city")}</Label>
              <Input
                id="mp-city"
                value={form.city}
                onChange={(e) => set("city")(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mp-email">{t("email")} *</Label>
            <Input
              id="mp-email"
              type="email"
              inputMode="email"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
              autoComplete="off"
              aria-invalid={emailInvalid}
              required
            />
            {emailInvalid && <p className="text-xs text-red-600">{t("emailInvalid")}</p>}
          </div>

          <FormattedPhoneInput
            id="mp-phone"
            label={t("phone")}
            value={form.phone}
            countryCode={indicatif}
            selectedCountryCode={countryIso}
            onPhoneChange={set("phone")}
            onCountryCodeChange={(dial, iso) => {
              setIndicatif(dial);
              setCountryIso(iso);
            }}
          />

          <div className="space-y-1.5">
            <Label>{t("language")}</Label>
            <div className="flex gap-2">
              {(["fr", "en"] as const).map((l) => (
                <Button
                  key={l}
                  type="button"
                  size="sm"
                  variant={language === l ? "default" : "outline"}
                  onClick={() => setLanguage(l)}
                >
                  {t(`languages.${l}`)}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mp-note">{t("note")}</Label>
            <Textarea
              id="mp-note"
              value={form.note}
              onChange={(e) => set("note")(e.target.value)}
              placeholder={t("notePlaceholder")}
              rows={3}
            />
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
            <input
              type="checkbox"
              checked={sendNow}
              onChange={(e) => setSendNow(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#53745D]"
            />
            <span>
              <span className="font-medium text-slate-900">{t("sendNow")}</span>
              <span className="block text-slate-500">{t("sendNowHint")}</span>
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => close(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              <UserPlus className="mr-2 h-4 w-4" />
              {create.isPending ? t("saving") : sendNow ? t("submitAndSend") : t("submit")}
            </Button>
          </div>
        </form>
      )}
    </GenericModal>
  );
}
