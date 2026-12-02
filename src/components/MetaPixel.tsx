"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";

/**
 * Pixels Meta (Facebook / Instagram) actifs.
 * - 2063602337538405 : pixel du compte publicitaire Kori Beauty (déc. 2026).
 * - 1791816544825246 : pixel historique, gardé tant que d'anciennes campagnes s'y réfèrent.
 * Chaque `fbq("track", …)` est envoyé à tous les pixels initialisés.
 */
const META_PIXEL_IDS = ["2063602337538405", "1791816544825246"];

/** Le back-office n'est pas suivi : on n'y mesure pas d'audience publicitaire. */
const isTrackedPath = (pathname: string) => !/^\/(fr|en)\/admin(\/|$)/.test(pathname);

type Fbq = (...args: unknown[]) => void;
const getFbq = (): Fbq | undefined =>
  typeof window !== "undefined" ? (window as unknown as { fbq?: Fbq }).fbq : undefined;

/**
 * Code de base du pixel, monté une fois dans `[locale]/layout.tsx`.
 * Le snippet Meta n'envoie un PageView qu'au chargement initial : les navigations
 * côté client (Next.js) sont envoyées ici à chaque changement de chemin.
 */
export function MetaPixel() {
  const pathname = usePathname() || "";
  const tracked = isTrackedPath(pathname);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!tracked) return;
    // Premier rendu : le PageView part avec le snippet ; on ne le double pas.
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    getFbq()?.("track", "PageView");
  }, [pathname, tracked]);

  // Back-office : le snippet n'est pas monté (s'il a déjà été chargé sur une
  // page publique, l'effet ci-dessus n'envoie plus rien tant qu'on y reste).
  if (!tracked) return null;

  return (
    <>
      <Script
        id="meta-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            ${META_PIXEL_IDS.map((id) => `fbq('init', '${id}');`).join("\n            ")}
            fbq('track', 'PageView');
          `,
        }}
      />
      <noscript>
        {META_PIXEL_IDS.map((id) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={id}
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`}
            alt=""
          />
        ))}
      </noscript>
    </>
  );
}

// Fonction utilitaire pour tracker des événements standard Meta Pixel
export const trackMetaEvent = (
  eventName: string,
  eventData?: Record<string, unknown>,
) => {
  getFbq()?.("track", eventName, eventData);
};

/**
 * Inscription d'un prestataire terminée.
 *
 * Email et téléphone ne vont PAS dans les paramètres de l'événement : Meta y
 * interdit les données personnelles et signale le pixel. Ils passent par la
 * correspondance avancée (`init` avec `em` / `ph`), que le pixel hache en SHA-256
 * dans le navigateur avant envoi.
 */
export const trackMetaConversion = (email?: string, phone?: string) => {
  const fbq = getFbq();
  if (!fbq) return;
  const userData: Record<string, string> = {};
  if (email) userData.em = email.trim().toLowerCase();
  // Format attendu : chiffres seulement, indicatif pays compris (ex. 15145551234).
  if (phone) userData.ph = phone.replace(/\D/g, "");
  if (Object.keys(userData).length > 0) {
    for (const id of META_PIXEL_IDS) fbq("init", id, userData);
  }
  fbq("track", "CompleteRegistration", { content_type: "prestataire_beaute" });
};
