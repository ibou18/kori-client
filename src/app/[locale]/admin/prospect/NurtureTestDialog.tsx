"use client";

import { GenericModal } from "@/app/components/GenericModal";
import { useSendNurtureTest } from "@/app/data/hooks";
import type { NurtureStep } from "@/app/data/services";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, ExternalLink, Send } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

/**
 * Envoi de test de chaque étape de relance prospect, sans attendre la séquence
 * (kori-server docs/PROSPECTS_META.md, « Tester les relances sans attendre »).
 */

const STEPS: NurtureStep[] = ["J0", "J1", "J3", "J7"];

type SentEntry = { step: NurtureStep; to: string; sms: string | null; signupUrl: string };

export function NurtureTestDialog({
  open,
  onOpenChange,
  prospect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Prospect réel : son prénom, sa langue et son vrai lien pré-rempli. */
  prospect?: { id: string; firstName: string; lastName: string; language?: string | null } | null;
}) {
  const t = useTranslations("admin.nurtureTest");
  const locale = useLocale();
  const [to, setTo] = useState("");
  const [lang, setLang] = useState<string>(prospect?.language || locale);
  const [smsTo, setSmsTo] = useState("");
  const [pendingStep, setPendingStep] = useState<NurtureStep | null>(null);
  const [sent, setSent] = useState<SentEntry[]>([]);
  const sendTest = useSendNurtureTest();

  const send = async (step: NurtureStep) => {
    setPendingStep(step);
    try {
      const result = await sendTest.mutateAsync({
        step,
        to: to.trim() || undefined,
        lang,
        prospectId: prospect?.id,
        smsTo: step === "J0" && smsTo.trim() ? smsTo.trim() : undefined,
      });
      setSent((prev) => [
        { step, to: result.email.to, sms: result.sms?.to ?? null, signupUrl: result.signupUrl },
        ...prev,
      ]);
    } catch {
      // Le hook affiche déjà l'erreur.
    } finally {
      setPendingStep(null);
    }
  };

  return (
    <GenericModal
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      description={t("description")}
      size="lg"
    >
      <div className="space-y-5">
        <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          {prospect
            ? t("prospect", { name: `${prospect.firstName} ${prospect.lastName}`.trim() })
            : t("noProspect")}
        </p>

        <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
          <div className="space-y-1.5">
            <Label htmlFor="nurture-test-to">{t("to")}</Label>
            <Input
              id="nurture-test-to"
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder={t("toPlaceholder")}
            />
            <p className="text-xs text-gray-500">{t("toHint")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nurture-test-lang">{t("lang")}</Label>
            <select
              id="nurture-test-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            >
              <option value="fr">{t("langs.fr")}</option>
              <option value="en">{t("langs.en")}</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="nurture-test-sms">{t("sms")}</Label>
          <Input
            id="nurture-test-sms"
            type="tel"
            value={smsTo}
            onChange={(e) => setSmsTo(e.target.value)}
            placeholder={t("smsPlaceholder")}
          />
        </div>

        <ul className="divide-y rounded-lg border">
          {STEPS.map((step) => (
            <li key={step} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm font-medium">{t(`steps.${step}`)}</span>
              <Button
                size="sm"
                onClick={() => send(step)}
                disabled={pendingStep !== null}
                className="bg-[#53745D] hover:bg-[#3d5a46]"
              >
                <Send className="mr-2 h-3.5 w-3.5" />
                {pendingStep === step ? t("sending") : t("send")}
              </Button>
            </li>
          ))}
        </ul>

        {sent.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              {t("history")}
            </p>
            <ul className="space-y-1.5 text-sm">
              {sent.map((entry, index) => (
                <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="font-mono text-xs text-gray-500">{entry.step}</span>
                  <span>{t("sent", { to: entry.to })}</span>
                  {entry.sms && <span>{t("sentSms", { phone: entry.sms })}</span>}
                  {prospect && (
                    <a
                      href={entry.signupUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#53745D] underline"
                    >
                      {t("openLink")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </GenericModal>
  );
}
