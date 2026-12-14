import type { BookingTranslator } from "./i18n";

/** Politique d'annulation renvoyée par POST /payments/quote (kori-server docs/CANCELLATION_POLICY.md). */
export interface QuoteCancellationPolicy {
  source: "SALON" | "KORI";
  noticeHours: number;
  lateRefundPercent: number;
  feeRefundNoticeHours: number;
}

/** « 24 h », « 2 jours » (jours entiers à partir de 48 h). */
export function formatNotice(t: BookingTranslator, hours: number): string {
  if (hours >= 48 && hours % 24 === 0) return t("cancellationPolicy.days", { days: hours / 24 });
  return t("cancellationPolicy.hours", { hours });
}

/**
 * Phrase courte affichée sous le titre « Paiement ». La politique du salon ne porte que
 * sur l'acompte : sans acompte, ou sans politique, c'est la règle Kori.
 */
export function cancellationPolicyText(
  t: BookingTranslator,
  policy: QuoteCancellationPolicy | undefined,
  hasDeposit: boolean,
): string {
  const feeNotice = formatNotice(t, policy?.feeRefundNoticeHours ?? 24);
  if (!hasDeposit) {
    return t("cancellationPolicy.noDeposit", { feeNotice });
  }
  if (!policy || policy.source === "KORI") {
    return t("cancellationPolicy.kori", { feeNotice });
  }
  const notice = formatNotice(t, policy.noticeHours);
  const late =
    policy.lateRefundPercent >= 100
      ? t("cancellationPolicy.lateFull")
      : policy.lateRefundPercent > 0
        ? t("cancellationPolicy.latePartial", { percent: policy.lateRefundPercent })
        : t("cancellationPolicy.lateNone");
  return t("cancellationPolicy.salon", { notice, late, feeNotice });
}
