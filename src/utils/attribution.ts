/**
 * Provenance marketing (UTM, identifiants de clic) — voir
 * kori-server/docs/MARKETING_ATTRIBUTION.md.
 *
 * Capturée à l'arrivée sur le site, gardée 30 jours dans le navigateur, puis
 * envoyée avec l'inscription d'un salon (`acquisition` de /auth/register-salon).
 */

export interface Attribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  fbclid?: string;
  ttclid?: string;
  gclid?: string;
  /** Page d'arrivée : chemin + query. */
  landingPath?: string;
  referrer?: string;
  /** ISO 8601 — moment de l'arrivée. */
  firstSeenAt: string;
}

export const ATTRIBUTION_STORAGE_KEY = "kori_attribution";
export const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Paramètre d'URL → champ. */
const PARAMS: [string, keyof Attribution][] = [
  ["utm_source", "utmSource"],
  ["utm_medium", "utmMedium"],
  ["utm_campaign", "utmCampaign"],
  ["utm_content", "utmContent"],
  ["utm_term", "utmTerm"],
  ["fbclid", "fbclid"],
  ["ttclid", "ttclid"],
  ["gclid", "gclid"],
];

/**
 * Lit la provenance dans l'URL d'arrivée. `null` si l'URL ne porte ni UTM
 * ni identifiant de clic : une visite directe n'est pas une campagne.
 */
export function parseAttribution(
  url: string,
  referrer: string,
  now: Date = new Date(),
): Attribution | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const result: Attribution = { firstSeenAt: now.toISOString() };
  let hasSignal = false;
  for (const [param, field] of PARAMS) {
    const value = parsed.searchParams.get(param)?.trim();
    if (value) {
      (result as unknown as Record<string, string>)[field] = value;
      hasSignal = true;
    }
  }
  if (!hasSignal) return null;

  result.landingPath = `${parsed.pathname}${parsed.search}`;
  // Un referrer interne (navigation dans le site) ne dit rien de la provenance.
  if (referrer) {
    try {
      if (new URL(referrer).origin !== parsed.origin) result.referrer = referrer;
    } catch {
      /* referrer illisible : ignoré */
    }
  }
  return result;
}

/** Une provenance stockée reste valable 30 jours. */
export function isAttributionFresh(
  attribution: Attribution,
  now: Date = new Date(),
): boolean {
  const seenAt = new Date(attribution.firstSeenAt).getTime();
  return !Number.isNaN(seenAt) && now.getTime() - seenAt <= ATTRIBUTION_TTL_MS;
}

/**
 * Dernier clic de campagne : une arrivée avec UTM remplace la précédente ;
 * une visite sans UTM garde l'ancienne tant qu'elle n'a pas expiré.
 */
export function mergeAttribution(
  stored: Attribution | null,
  incoming: Attribution | null,
  now: Date = new Date(),
): Attribution | null {
  if (incoming) return incoming;
  return stored && isAttributionFresh(stored, now) ? stored : null;
}

/** Le stockage peut être indisponible (navigation privée, cookies bloqués) : jamais d'exception. */
const readStored = (): Attribution | null => {
  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value && typeof value === "object" && typeof value.firstSeenAt === "string"
      ? (value as Attribution)
      : null;
  } catch {
    return null;
  }
};

/** À appeler une fois au chargement d'une page. */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  const incoming = parseAttribution(window.location.href, document.referrer);
  if (!incoming) return;
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(incoming));
  } catch {
    /* stockage indisponible : la provenance ne sera pas transmise */
  }
}

/** Provenance à joindre à une inscription, ou `undefined` si aucune (ou expirée). */
export function getAttribution(): Attribution | undefined {
  if (typeof window === "undefined") return undefined;
  const incoming = parseAttribution(window.location.href, document.referrer);
  return mergeAttribution(readStored(), incoming) ?? undefined;
}
