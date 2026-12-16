import type admin from "../../messages/fr/admin.json";
import type auth from "../../messages/fr/auth.json";
import type booking from "../../messages/fr/booking.json";
import type common from "../../messages/fr/common.json";
import type directory from "../../messages/fr/directory.json";
import type home from "../../messages/fr/home.json";
import type invite from "../../messages/fr/invite.json";
import type pro from "../../messages/fr/pro.json";
import type proSalon from "../../messages/fr/proSalon.json";
import type proServices from "../../messages/fr/proServices.json";
import type proShop from "../../messages/fr/proShop.json";
import type proBookings from "../../messages/fr/proBookings.json";
import type salon from "../../messages/fr/salon.json";
import type shop from "../../messages/fr/shop.json";
import type { Locale } from "./config";

/** Un namespace = un fichier messages/<langue>/<namespace>.json. */
export const NAMESPACES = [
  "common",
  "directory",
  "home",
  "salon",
  "booking",
  "shop",
  "auth",
  "invite",
  "admin",
  "pro",
  "proSalon",
  "proServices",
  "proShop",
  "proBookings",
] as const;
export type Namespace = (typeof NAMESPACES)[number];

/** Forme des messages, tirée du français (langue source). */
export type Messages = {
  common: typeof common;
  directory: typeof directory;
  home: typeof home;
  salon: typeof salon;
  booking: typeof booking;
  shop: typeof shop;
  auth: typeof auth;
  invite: typeof invite;
  admin: typeof admin;
  pro: typeof pro;
  proSalon: typeof proSalon;
  proServices: typeof proServices;
  proShop: typeof proShop;
  proBookings: typeof proBookings;
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  const entries = await Promise.all(
    NAMESPACES.map(
      async (ns) =>
        [ns, (await import(`../../messages/${locale}/${ns}.json`)).default] as const,
    ),
  );
  return Object.fromEntries(entries) as Messages;
}
