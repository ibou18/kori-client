/**
 * Traducteur `booking` en français pour les tests unitaires des helpers
 * (les libellés vérifiés sont ceux de messages/fr/booking.json).
 */
import { createTranslator } from "next-intl";

import frBooking from "../../../../../../../messages/fr/booking.json";
import type { BookingTranslator } from "./i18n";

export const frBookingT = createTranslator({
  locale: "fr",
  // Seul le namespace `booking` est chargé : les autres ne servent pas aux helpers testés.
  messages: { booking: frBooking } as IntlMessages,
  namespace: "booking",
}) as unknown as BookingTranslator;
