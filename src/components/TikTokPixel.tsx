"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";

/**
 * Pixel TikTok du compte publicitaire Kori Beauty (déc. 2026).
 * Il remplace D6LRVRRC77U160FIBSF0, qui n'était chargé que sur /inscription.
 */
const TIKTOK_PIXEL_ID = "DC7N26JC77U1013HHO0G";

/** Le back-office n'est pas suivi : on n'y mesure pas d'audience publicitaire. */
const isTrackedPath = (pathname: string) => !/^\/(fr|en)\/admin(\/|$)/.test(pathname);

interface Ttq {
  page: () => void;
  track: (event: string, data?: Record<string, unknown>) => void;
  identify: (data: Record<string, string>) => void;
}
const getTtq = (): Ttq | undefined =>
  typeof window !== "undefined" ? (window as unknown as { ttq?: Ttq }).ttq : undefined;

/**
 * Code de base du pixel, monté une fois dans `[locale]/layout.tsx`.
 * Le snippet n'envoie `page()` qu'au chargement initial : les navigations côté
 * client (Next.js) sont envoyées ici à chaque changement de chemin.
 */
export function TikTokPixel() {
  const pathname = usePathname() || "";
  const tracked = isTrackedPath(pathname);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!tracked) return;
    // Premier rendu : la page part avec le snippet ; on ne la double pas.
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    getTtq()?.page();
  }, [pathname, tracked]);

  if (!tracked) return null;

  return (
    <Script
      id="tiktok-pixel"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          !function (w, d, t) {
            w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
            var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
            ;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
            ttq.load('${TIKTOK_PIXEL_ID}');
            ttq.page();
          }(window, document, 'ttq');
        `,
      }}
    />
  );
}

// Fonction utilitaire pour tracker des événements standard TikTok
export const trackTikTokEvent = (
  eventName: string,
  eventData?: Record<string, unknown>,
) => {
  getTtq()?.track(eventName, eventData);
};

/**
 * Inscription d'un prestataire terminée.
 *
 * Email et téléphone ne vont PAS dans les paramètres de l'événement : ils passent
 * par `ttq.identify` (correspondance avancée), que le pixel hache en SHA-256
 * dans le navigateur avant envoi.
 */
export const trackTikTokConversion = (email?: string, phone?: string) => {
  const ttq = getTtq();
  if (!ttq) return;
  const userData: Record<string, string> = {};
  if (email) userData.email = email.trim().toLowerCase();
  // Format E.164 attendu par TikTok : « + » puis chiffres (ex. +15145551234).
  if (phone) userData.phone_number = `+${phone.replace(/\D/g, "")}`;
  if (Object.keys(userData).length > 0) ttq.identify(userData);
  ttq.track("CompleteRegistration", { content_type: "prestataire_beaute" });
};
