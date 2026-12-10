import type admin from "../../messages/fr/admin.json";
import type auth from "../../messages/fr/auth.json";
import type booking from "../../messages/fr/booking.json";
import type common from "../../messages/fr/common.json";
import type home from "../../messages/fr/home.json";
import type invite from "../../messages/fr/invite.json";
import type salon from "../../messages/fr/salon.json";
import type shop from "../../messages/fr/shop.json";
import type { Locale } from "./config";

/** Un namespace = un fichier messages/<langue>/<namespace>.json. */
export const NAMESPACES = [
  "common",
  "home",
  "salon",
  "booking",
  "shop",
  "auth",
  "invite",
  "admin",
] as const;
export type Namespace = (typeof NAMESPACES)[number];

/** Forme des messages, tirée du français (langue source). */
export type Messages = {
  common: typeof common;
  home: typeof home;
  salon: typeof salon;
  booking: typeof booking;
  shop: typeof shop;
  auth: typeof auth;
  invite: typeof invite;
  admin: typeof admin;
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
