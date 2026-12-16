import { JsonLd } from "@/components/JsonLd";
import {
  absoluteUrl,
  buildOpenGraph,
  buildTwitter,
  noIndexRobots,
  siteConfig,
} from "@/config/site";
import { hreflang, localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/**
 * Métadonnées des pages prestation partagées.
 * La page est un composant client : le service est relu ici, côté serveur.
 */

const API_BASE_URL =
  process.env.NEXT_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:2020/api";

interface PublicService {
  id: string;
  name: string;
  description?: string | null;
  photos?: Array<{ url: string }>;
  options?: Array<{ price: number; discountPrice?: number | null }>;
  salon?: { id: string; name: string } | null;
}

const truncate = (text: string, max: number) =>
  text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;

async function fetchPublicService(
  salonId: string,
  serviceId: string,
  locale: string,
): Promise<PublicService | null> {
  try {
    const language = locale === "en" ? "en" : "fr";
    const res = await fetch(
      `${API_BASE_URL}/salons/${encodeURIComponent(salonId)}/services/${encodeURIComponent(serviceId)}?lang=${language}`,
      {
        headers: { "X-App-Language": language },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success && json?.data?.name ? (json.data as PublicService) : null;
  } catch {
    return null;
  }
}

function prices(service: PublicService): number[] {
  return (service.options ?? [])
    .map((option) =>
      typeof option.discountPrice === "number" && option.discountPrice > 0
        ? option.discountPrice
        : option.price,
    )
    .filter((price) => typeof price === "number" && price > 0);
}

type Params = Promise<{ locale: string; salonId: string; serviceId: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, salonId, serviceId } = await params;
  const service = await fetchPublicService(salonId, serviceId, locale);
  const t = await getTranslations({ locale, namespace: "salon" });
  const alternates = localizedAlternates(locale, `/service/${salonId}/${serviceId}`);

  if (!service) {
    return {
      title: t("metadata.serviceFallbackTitle"),
      description: t("metadata.serviceFallbackDescription"),
      alternates,
      robots: noIndexRobots,
    };
  }

  const salonName = service.salon?.name;
  const title = salonName
    ? t("metadata.serviceTitle", { service: service.name, salon: salonName })
    : service.name;
  const description = truncate(
    service.description?.trim() ||
      (salonName
        ? t("metadata.serviceDescription", { service: service.name, salon: salonName })
        : t("metadata.serviceFallbackDescription")),
    160,
  );
  const image = service.photos?.find((photo) => photo.url)?.url;

  return {
    title,
    description,
    alternates,
    openGraph: buildOpenGraph({
      title,
      description,
      url: absoluteUrl(alternates.canonical),
      locale: ogLocale(locale),
      ...(image ? { images: [{ url: image, alt: service.name }] } : {}),
    }),
    twitter: buildTwitter({ title, description, ...(image ? { image } : {}) }),
  };
}

export default async function ServiceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Params;
}) {
  const { locale, salonId, serviceId } = await params;
  const service = await fetchPublicService(salonId, serviceId, locale);
  if (!service) return children;

  const t = await getTranslations({ locale, namespace: "salon" });
  const salonName = service.salon?.name;
  const description =
    service.description?.trim() ||
    (salonName
      ? t("metadata.serviceDescription", { service: service.name, salon: salonName })
      : t("metadata.serviceFallbackDescription"));
  const amount = prices(service);
  const pageUrl = absoluteUrl(localizedPath(locale, `/service/${salonId}/${serviceId}`));

  const structuredData: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description,
    url: pageUrl,
    inLanguage: hreflang(locale),
    provider: salonName
      ? {
          "@type": "BeautySalon",
          name: salonName,
          url: absoluteUrl(localizedPath(locale, `/salon/${salonId}`)),
        }
      : { "@id": `${siteConfig.url}/#organization` },
    ...(amount.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "CAD",
            lowPrice: Math.min(...amount),
            highPrice: Math.max(...amount),
            offerCount: amount.length,
          },
        }
      : {}),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      {children}
    </>
  );
}
