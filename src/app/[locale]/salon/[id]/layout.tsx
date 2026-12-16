import { JsonLd } from "@/components/JsonLd";
import { hreflang, localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import { cityPath, citySlug } from "@/lib/directory";
import Link from "next/link";
import {
  absoluteUrl,
  buildOpenGraph,
  buildTwitter,
  noIndexRobots,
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

interface PublicOffer {
  id: string;
  name: string;
  description?: string;
  options?: Array<{ price: number; discountPrice?: number | null }>;
}

interface PublicSalon {
  id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  address?: {
    street?: string;
    city?: string;
    postalCode?: string;
    country?: string;
    province?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  photos?: Array<{ url: string; isMain?: boolean; isActive?: boolean }>;
  services?: PublicOffer[];
  salonTypes?: string[];
  openingHours?: Record<string, DayHours>;
  rating?: number;
  reviewCount?: number;
  ratings?: Array<{ rating: number; isVisible?: boolean }>;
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

async function fetchPublicSalon(
  id: string,
  locale: string,
): Promise<PublicSalon | null> {
  try {
    const language = locale === "en" ? "en" : "fr";
    const res = await fetch(
      `${API_BASE_URL}/salons/${encodeURIComponent(id)}/detail?lang=${language}`,
      {
        headers: { "X-App-Language": language },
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

/**
 * Même règle que la visibilité dans l'app : actif, au moins une photo,
 * et pas une liste de prestations explicitement vide.
 */
function isIndexableSalon(salon: PublicSalon): boolean {
  if (salon.isActive === false) return false;
  const hasPhoto = (salon.photos ?? []).some(
    (photo) => Boolean(photo.url) && photo.isActive !== false,
  );
  if (!hasPhoto) return false;
  if (
    Array.isArray(salon.services) &&
    !salon.services.some((service) => Boolean(service.name))
  ) {
    return false;
  }
  return true;
}

function optionPrices(
  options: PublicOffer["options"],
): number[] {
  return (options ?? [])
    .map((option) =>
      typeof option.discountPrice === "number" && option.discountPrice > 0
        ? option.discountPrice
        : option.price,
    )
    .filter((price) => typeof price === "number" && price > 0);
}

function aggregateRating(salon: PublicSalon): {
  ratingValue: number;
  reviewCount: number;
} | null {
  if (salon.rating && salon.reviewCount) {
    return {
      ratingValue: Number(salon.rating.toFixed(1)),
      reviewCount: salon.reviewCount,
    };
  }
  const values = (salon.ratings ?? [])
    .filter((review) => review.isVisible !== false)
    .map((review) => review.rating)
    .filter((rating) => typeof rating === "number" && rating > 0);
  if (!values.length) return null;
  const average = values.reduce((sum, rating) => sum + rating, 0) / values.length;
  return {
    ratingValue: Number(average.toFixed(1)),
    reviewCount: values.length,
  };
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
  const photos = (salon.photos ?? []).filter((p) => p.url && p.isActive !== false);
  return (photos.find((p) => p.isMain) ?? photos[0])?.url;
}

type Params = Promise<{ locale: string; id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id, locale } = await params;
  const salon = await fetchPublicSalon(id, locale);
  const t = await getTranslations({ locale, namespace: "salon" });
  const alternates = localizedAlternates(locale, `/salon/${id}`);

  if (!salon || !isIndexableSalon(salon)) {
    return {
      title: salon ? describeSalon(salon, t).title : t("metadata.fallbackTitle"),
      alternates,
      robots: noIndexRobots,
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
  const salon = await fetchPublicSalon(id, locale);

  if (!salon || !isIndexableSalon(salon)) return children;

  const t = await getTranslations({ locale, namespace: "salon" });
  const { description } = describeSalon(salon, t);
  const rating = aggregateRating(salon);
  const pageUrl = absoluteUrl(localizedPath(locale, `/salon/${id}`));
  const offers = (salon.services ?? [])
    .filter((service) => service.name && optionPrices(service.options).length > 0)
    .slice(0, 24)
    .map((service, index) => {
      const servicePrices = optionPrices(service.options);
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Offer",
          url: absoluteUrl(localizedPath(locale, `/service/${id}/${service.id}`)),
          priceCurrency: "CAD",
          price: Math.min(...servicePrices),
          itemOffered: {
            "@type": "Service",
            name: service.name,
            ...(service.description ? { description: service.description } : {}),
          },
        },
      };
    });
  const latitude = salon.address?.latitude;
  const longitude = salon.address?.longitude;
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
  const images = (salon.photos ?? [])
    .filter((photo) => photo.url && photo.isActive !== false)
    .map((photo) => photo.url);

  const structuredData: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isHairSalon ? "HairSalon" : "BeautySalon",
    // @id identifie le salon : stable quelle que soit la langue de la page.
    "@id": absoluteUrl(`/fr/salon/${id}#salon`),
    name: salon.name,
    description,
    url: pageUrl,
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
    ...(typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude,
            longitude,
          },
        }
      : {}),
    ...(rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.ratingValue,
            reviewCount: rating.reviewCount,
          },
        }
      : {}),
    ...(offers.length
      ? { hasOfferCatalog: { "@type": "OfferCatalog", name: salon.name, itemListElement: offers } }
      : {}),
    potentialAction: {
      "@type": "ReserveAction",
      target: pageUrl,
    },
    isPartOf: { "@id": `${siteConfig.url}/#website` },
  };

  const cityName = salon.address?.city?.trim() ?? "";
  const cityHref = cityName ? cityPath(locale, citySlug(cityName)) : "";
  const crumbs = [
    {
      "@type": "ListItem",
      position: 1,
      name: t("metadata.breadcrumbHome"),
      item: absoluteUrl(localizedPath(locale)),
    },
    ...(cityHref
      ? [
          {
            "@type": "ListItem",
            position: 2,
            name: cityName,
            item: absoluteUrl(cityHref),
          },
        ]
      : []),
    {
      "@type": "ListItem",
      position: cityHref ? 3 : 2,
      name: salon.name,
      item: pageUrl,
    },
  ];

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs,
  };

  return (
    <>
      <JsonLd data={[structuredData, breadcrumb]} />
      {cityHref && (
        <p className="mb-4 text-sm">
          <Link href={cityHref} className="text-gray-600 underline decoration-gray-300 underline-offset-4 hover:text-gray-900">
            {t("metadata.salonsInCity", { city: cityName })}
          </Link>
        </p>
      )}
      {children}
    </>
  );
}
