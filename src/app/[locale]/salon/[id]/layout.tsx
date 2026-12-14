import { JsonLd } from "@/components/JsonLd";
import { hreflang, localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import {
  absoluteUrl,
  buildOpenGraph,
  buildTwitter,
  siteConfig,
} from "@/config/site";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/**
 * Métadonnées SEO et JSON-LD des pages salon publiques.
 * La page elle-même est un composant client : le salon est donc récupéré ici,
 * côté serveur, avec cache d'une heure. En cas d'échec, métadonnées génériques.
 */

const API_BASE_URL =
  process.env.NEXT_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:2020/api";

type DayHours = { open: string; close: string } | null | undefined;

interface PublicSalon {
  id: string;
  name: string;
  description?: string;
  address?: {
    street?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    province?: string;
  };
  photos?: Array<{ url: string; isMain?: boolean }>;
  salonTypes?: string[];
  openingHours?: Record<string, DayHours>;
  rating?: number;
  reviewCount?: number;
}

/** Type de salon → libellé d'activité (`salon.metadata.activities.<clé>`). */
const SALON_ACTIVITY_KEYS = {
  HAIRDRESSER: "HAIRDRESSER",
  BARBER: "BARBER",
  MANICURIST: "MANICURIST",
  NAIL_SALON: "MANICURIST",
  SPA: "SPA",
  BEAUTY: "BEAUTY",
  MAQUILLAGE: "MAQUILLAGE",
  CILS: "CILS",
  BODY_CARE: "BODY_CARE",
} as const;

type SalonTranslate = Awaited<ReturnType<typeof getTranslations<"salon">>>;

const SCHEMA_DAYS: Record<string, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

async function fetchPublicSalon(id: string): Promise<PublicSalon | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/salons/${encodeURIComponent(id)}/detail`,
      {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success && json?.data?.name ? (json.data as PublicSalon) : null;
  } catch {
    return null;
  }
}

const truncate = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

function describeSalon(salon: PublicSalon, t: SalonTranslate) {
  const types = Array.from(
    new Set(
      (salon.salonTypes ?? [])
        .filter((type): type is keyof typeof SALON_ACTIVITY_KEYS => type in SALON_ACTIVITY_KEYS)
        .map((type) => t(`metadata.activities.${SALON_ACTIVITY_KEYS[type]}`))
    )
  );
  const city = salon.address?.city;
  const activity = types.length
    ? types.join(", ").toLowerCase()
    : t("metadata.activityFallback");
  const name = salon.name;
  const base = salon.description?.trim()
    ? salon.description.trim()
    : city
      ? t("metadata.discoverInCity", { name, city })
      : t("metadata.discover", { name });
  return {
    title: city
      ? t("metadata.titleInCity", { name, activity, city })
      : t("metadata.title", { name, activity }),
    description: truncate(`${base} ${t("metadata.bookOnline")}`, 160),
    types,
  };
}

function getMainPhoto(salon: PublicSalon) {
  const photos = (salon.photos ?? []).filter((p) => p.url);
  return (photos.find((p) => p.isMain) ?? photos[0])?.url;
}

type Params = Promise<{ locale: string; id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id, locale } = await params;
  const salon = await fetchPublicSalon(id);
  const t = await getTranslations({ locale, namespace: "salon" });
  const alternates = localizedAlternates(locale, `/salon/${id}`);

  if (!salon) {
    return {
      title: t("metadata.fallbackTitle"),
      alternates,
    };
  }

  const { title, description } = describeSalon(salon, t);
  const image = getMainPhoto(salon);

  return {
    title,
    description,
    alternates,
    openGraph: buildOpenGraph({
      title,
      description,
      url: absoluteUrl(alternates.canonical),
      locale: ogLocale(locale),
      ...(image ? { images: [{ url: image, alt: salon.name }] } : {}),
    }),
    twitter: buildTwitter({ title, description, ...(image ? { image } : {}) }),
  };
}

export default async function SalonLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const { id, locale } = await params;
  const salon = await fetchPublicSalon(id);

  if (!salon) return children;

  const t = await getTranslations({ locale, namespace: "salon" });
  const { description } = describeSalon(salon, t);
  const isHairSalon = salon.salonTypes?.some((t) =>
    ["HAIRDRESSER", "BARBER"].includes(t)
  );
  const openingHours = Object.entries(salon.openingHours ?? {})
    .filter(([day, hours]) => SCHEMA_DAYS[day] && hours?.open && hours?.close)
    .map(([day, hours]) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: SCHEMA_DAYS[day],
      opens: hours!.open,
      closes: hours!.close,
    }));
  const images = (salon.photos ?? []).map((p) => p.url).filter(Boolean);

  const structuredData: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isHairSalon ? "HairSalon" : "BeautySalon",
    // @id identifie le salon : stable quelle que soit la langue de la page.
    "@id": absoluteUrl(`/fr/salon/${id}#salon`),
    name: salon.name,
    description,
    url: absoluteUrl(localizedPath(locale, `/salon/${id}`)),
    inLanguage: hreflang(locale),
    ...(images.length ? { image: images.slice(0, 5) } : {}),
    ...(salon.address
      ? {
          address: {
            "@type": "PostalAddress",
            // Adresse masquée par la prestataire : rue vide, on ne publie que ville et code postal.
            streetAddress: salon.address.street?.trim() || undefined,
            addressLocality: salon.address.city,
            addressRegion: salon.address.province,
            postalCode: salon.address.postalCode,
            addressCountry: salon.address.country || "CA",
          },
        }
      : {}),
    ...(openingHours.length ? { openingHoursSpecification: openingHours } : {}),
    ...(salon.rating && salon.reviewCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(salon.rating.toFixed(1)),
            reviewCount: salon.reviewCount,
          },
        }
      : {}),
    potentialAction: {
      "@type": "ReserveAction",
      target: absoluteUrl(localizedPath(locale, `/salon/${id}`)),
    },
    isPartOf: { "@id": `${siteConfig.url}/#website` },
  };

  return (
    <>
      <JsonLd data={structuredData} />
      {children}
    </>
  );
}
