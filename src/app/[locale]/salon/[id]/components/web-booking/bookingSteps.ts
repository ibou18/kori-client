import { getCombinedAvailableLocations } from "./bookingLocation";
import type { BookingTranslator } from "./i18n";
import type { WebBookingServicePayload, WebBookingStep } from "./types";

/**
 * L'étape lieu n'a de sens que si le domicile est possible pour TOUTES les
 * prestations choisies (et proposé par le salon).
 */
export function showWebBookingLocationStep(
  salonOffersHomeService: boolean,
  services: WebBookingServicePayload[],
): boolean {
  if (!salonOffersHomeService || services.length === 0) return false;
  return getCombinedAvailableLocations(services).includes("HOME_ONLY");
}

/** Prestations → lieu? → créneau → remarques → compte? → paiement (auth skip si déjà connecté). */
export function buildWebBookingSteps(
  salonOffersHomeService: boolean,
  services: WebBookingServicePayload[],
  authenticated = false,
): WebBookingStep[] {
  const steps: WebBookingStep[] = ["service"];
  if (showWebBookingLocationStep(salonOffersHomeService, services)) {
    steps.push("location");
  }
  steps.push("slot", "notes");
  if (!authenticated) {
    steps.push("auth");
  }
  steps.push("pay");
  return steps;
}

/** Libellé court de l'étape (« Créneau »). */
export function getWebBookingStepLabel(t: BookingTranslator, step: WebBookingStep): string {
  return t(`steps.labels.${step}`);
}

/** Titre de l'étape (maquette KAN-16), posé en police d'affichage du salon. */
export function getWebBookingStepTitle(t: BookingTranslator, step: WebBookingStep): string {
  return t(`steps.titles.${step}`);
}

export function getNextWebBookingStep(
  current: WebBookingStep,
  salonOffersHomeService: boolean,
  services: WebBookingServicePayload[],
  authenticated = false,
): WebBookingStep | null {
  const steps = buildWebBookingSteps(
    salonOffersHomeService,
    services,
    authenticated,
  );
  const i = steps.indexOf(current);
  if (i < 0 || i >= steps.length - 1) return null;
  return steps[i + 1];
}

export function getPreviousWebBookingStep(
  current: WebBookingStep,
  salonOffersHomeService: boolean,
  services: WebBookingServicePayload[],
  authenticated = false,
): WebBookingStep | null {
  const steps = buildWebBookingSteps(
    salonOffersHomeService,
    services,
    authenticated,
  );
  const i = steps.indexOf(current);
  if (i <= 0) return null;
  return steps[i - 1];
}

export function getPreviousWebBookingStepLabel(
  t: BookingTranslator,
  current: WebBookingStep,
  salonOffersHomeService: boolean,
  services: WebBookingServicePayload[],
  authenticated = false,
): string | null {
  const previous = getPreviousWebBookingStep(
    current,
    salonOffersHomeService,
    services,
    authenticated,
  );
  return previous ? getWebBookingStepLabel(t, previous) : null;
}
