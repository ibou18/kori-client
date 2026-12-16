import { isLocale, type Locale } from "@/i18n/config";

/**
 * Slug de ville. Même règle que `kori-server/src/utils/directoryUtils.ts` :
 * les deux doivent rester identiques, les liens du site pointent vers ce slug.
 */
const CITY_ALIASES: Record<string, string> = {
  "quebec-city": "quebec",
  "ville-de-quebec": "quebec",
  "ville-de-montreal": "montreal",
};

export function citySlug(city: string): string {
  const base = city
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return CITY_ALIASES[base] ?? base;
}

export const TRADE_IDS = ["braids", "barber", "nails", "lashes", "makeup"] as const;
export type TradeId = (typeof TRADE_IDS)[number];

export const TRADE_SLUGS: Record<TradeId, Record<Locale, string>> = {
  braids: { fr: "tresses", en: "braids" },
  barber: { fr: "barbier", en: "barber" },
  nails: { fr: "manucure", en: "manicure" },
  lashes: { fr: "cils", en: "lashes" },
  makeup: { fr: "maquillage", en: "makeup" },
};

export function tradeIdFromSlug(slug: string): TradeId | null {
  for (const id of TRADE_IDS) {
    if (TRADE_SLUGS[id].fr === slug || TRADE_SLUGS[id].en === slug) return id;
  }
  return null;
}

export function tradePath(locale: string, city: string, tradeId: TradeId): string {
  const lang: Locale = isLocale(locale) ? locale : "fr";
  return `/${lang}/${city}/${TRADE_SLUGS[tradeId][lang]}`;
}

export function cityPath(locale: string, city: string): string {
  const lang: Locale = isLocale(locale) ? locale : "fr";
  return `/${lang}/${city}`;
}

export type DirectoryTradeSummary = {
  id: TradeId;
  count: number;
  indexable: boolean;
  updatedAt: string;
};

export type DirectoryCitySummary = {
  slug: string;
  name: string;
  count: number;
  indexable: boolean;
  updatedAt: string;
  trades: DirectoryTradeSummary[];
};

export type DirectorySalonCard = {
  id: string;
  name: string;
  description: string | null;
  photoUrl: string | null;
  rating: number | null;
  reviewCount: number;
};

export type DirectoryPageData = {
  city: { slug: string; name: string };
  tradeId: TradeId | null;
  count: number;
  indexable: boolean;
  updatedAt: string;
  salons: DirectorySalonCard[];
  trades: DirectoryTradeSummary[];
  cities: Pick<DirectoryCitySummary, "slug" | "name" | "count" | "indexable">[];
};

const API_BASE_URL =
  process.env.NEXT_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:2020/api";

const langOf = (locale: string) => (locale === "en" ? "en" : "fr");

export async function fetchDirectoryIndex(locale: string): Promise<DirectoryCitySummary[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/salons/directory?lang=${langOf(locale)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { success?: boolean; data?: { cities?: DirectoryCitySummary[] } };
    return Array.isArray(json?.data?.cities) ? json.data.cities : [];
  } catch {
    return [];
  }
}

/** `null` si la ville ou le métier n'existe pas. Une erreur réseau est relancée. */
export async function fetchDirectoryPage(
  locale: string,
  city: string,
  tradeId: TradeId | null,
): Promise<DirectoryPageData | null> {
  const path = tradeId ? `${encodeURIComponent(city)}/${tradeId}` : encodeURIComponent(city);
  const res = await fetch(
    `${API_BASE_URL}/salons/directory/${path}?lang=${langOf(locale)}`,
    {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Annuaire indisponible");
  const json = (await res.json()) as { success?: boolean; data?: DirectoryPageData };
  if (!json?.success || !json.data?.city?.slug) throw new Error("Annuaire indisponible");
  return json.data;
}
