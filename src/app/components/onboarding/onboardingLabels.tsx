"use client";

import type { OnboardingStage, OnboardingStepKey } from "@/app/data/services";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

/** Libellés partagés de l'activation des salons (namespace `admin.activation`). */

export const ONBOARDING_STEP_KEYS: OnboardingStepKey[] = [
  "profile",
  "photos",
  "services",
  "stripeStarted",
  "stripeActive",
  "miniSiteShared",
  "depositEnabled",
  "firstBooking",
  "firstReview",
];

const BLOCKED_REASONS = ["NO_CUSTOM_SERVICES_D7", "STRIPE_INACTIVE_D14", "NO_BOOKING_D30"] as const;

export function useStepLabel() {
  const t = useTranslations("admin.activation.steps");
  return (key: string) =>
    (ONBOARDING_STEP_KEYS as string[]).includes(key) ? t(key as OnboardingStepKey) : key;
}

export function useBlockedReasonLabel() {
  const t = useTranslations("admin.activation.blocked");
  return (reason: string) => {
    const known = BLOCKED_REASONS.find((r) => r === reason);
    return known ? t(known) : reason;
  };
}

const STAGE_CLASSES: Record<OnboardingStage, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800",
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  BLOCKED: "bg-red-100 text-red-800",
};

export function StageBadge({ stage }: { stage: OnboardingStage }) {
  const t = useTranslations("admin.activation.stage");
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", STAGE_CLASSES[stage])}>
      {t(stage)}
    </span>
  );
}
