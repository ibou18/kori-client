import { siteConfig } from "@/config/site";
import { defaultLocale, locales } from "@/i18n/config";
import { languageAlternates } from "@/i18n/seo";
import { fetchDirectoryIndex, tradePath, type DirectoryCitySummary } from "@/lib/directory";
import type { MetadataRoute } from "next";

type Route = {
  /** Chemin sans préfixe de langue (« » pour l'accueil). */
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  /** Page traduite : une entrée par langue, liées entre elles par hreflang. */
  translated: boolean;
};

const PUBLIC_ROUTES: Route[] = [
  { path: "", priority: 1, changeFrequency: "weekly", translated: true },
  { path: "/inscription", priority: 0.9, changeFrequency: "monthly", translated: true },
  { path: "/support", priority: 0.5, changeFrequency: "monthly", translated: true },
  // Textes légaux : en français seulement (traduction à faire valider).
  { path: "/terms/cgu-pro", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/cgu-client", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/cgv", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/privacy-policy", priority: 0.3, changeFrequency: "yearly", translated: false },
  {
    path: "/terms/cancellation-policy",
    priority: 0.3,
    changeFrequency: "yearly",
    translated: false,
  },
];

const API_BASE_URL =
  process.env.NEXT_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:2020/api";

const SALON_ID = /^[a-zA-Z0-9_-]{8,64}$/;

type IndexableSalon = { id: string; updatedAt?: string };

const absolute = (path: string) => `${siteConfig.url}${path}`;

/**
 * Mini-sites publics. L'endpoint ne calcule pas les disponibilités :
 * un échec (API absente au build) laisse le sitemap des pages statiques intact.
 */
async function fetchIndexableSalons(): Promise<IndexableSalon[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/salons/sitemap`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { success?: boolean; data?: IndexableSalon[] };
    if (!json?.success || !Array.isArray(json.data)) return [];
    return json.data.filter((salon) => SALON_ID.test(salon?.id ?? ""));
  } catch {
    return [];
  }
}

function staticEntries(lastModified: Date): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.flatMap(({ path, priority, changeFrequency, translated }) => {
    if (!translated) {
      return [
        {
          url: absolute(`/${defaultLocale}${path}`),
          lastModified,
          changeFrequency,
          priority,
        },
      ];
    }
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, p]) => [lang, absolute(p)]),
    );
    return locales.map((locale) => ({
      url: absolute(`/${locale}${path}`),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
    }));
  });
}

function salonEntries(salons: IndexableSalon[]): MetadataRoute.Sitemap {
  return salons.flatMap((salon) => {
    const path = `/salon/${salon.id}`;
    const updated = salon.updatedAt ? new Date(salon.updatedAt) : undefined;
    const lastModified =
      updated && !Number.isNaN(updated.getTime()) ? updated : undefined;
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, p]) => [lang, absolute(p)]),
    );
    return locales.map((locale) => ({
      url: absolute(`/${locale}${path}`),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      alternates: { languages },
    }));
  });
}

function directoryEntries(cities: DirectoryCitySummary[]): MetadataRoute.Sitemap {
  return cities.flatMap((city) => {
    const entries: MetadataRoute.Sitemap = [];
    const cityUpdated = new Date(city.updatedAt);
    const cityModified = Number.isNaN(cityUpdated.getTime()) ? undefined : cityUpdated;
    if (city.indexable) {
      const path = `/${city.slug}`;
      const languages = Object.fromEntries(
        Object.entries(languageAlternates(path)).map(([lang, p]) => [lang, absolute(p)]),
      );
      entries.push(
        ...locales.map((locale) => ({
          url: absolute(`/${locale}${path}`),
          ...(cityModified ? { lastModified: cityModified } : {}),
          changeFrequency: "weekly" as const,
          priority: 0.6,
          alternates: { languages },
        })),
      );
    }
    for (const trade of city.trades) {
      if (!trade.indexable) continue;
      const tradeUpdated = new Date(trade.updatedAt);
      const tradeModified = Number.isNaN(tradeUpdated.getTime()) ? cityModified : tradeUpdated;
      const languages = {
        "fr-CA": absolute(tradePath("fr", city.slug, trade.id)),
        "en-CA": absolute(tradePath("en", city.slug, trade.id)),
        "x-default": absolute(tradePath("fr", city.slug, trade.id)),
      };
      entries.push(
        ...locales.map((locale) => ({
          url: absolute(tradePath(locale, city.slug, trade.id)),
          ...(tradeModified ? { lastModified: tradeModified } : {}),
          changeFrequency: "weekly" as const,
          priority: 0.7,
          alternates: { languages },
        })),
      );
    }
    return entries;
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const [salons, cities] = await Promise.all([
    fetchIndexableSalons(),
    fetchDirectoryIndex(defaultLocale),
  ]);
  return [...staticEntries(lastModified), ...directoryEntries(cities), ...salonEntries(salons)];
}
