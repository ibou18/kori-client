import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, buildOpenGraph, buildTwitter, noIndexRobots } from "@/config/site";
import { isLocale, type Locale } from "@/i18n/config";
import { ogLocale } from "@/i18n/seo";
import {
  cityPath,
  citySlug,
  fetchDirectoryPage,
  tradeIdFromSlug,
  tradePath,
  type DirectoryPageData,
  type TradeId,
} from "@/lib/directory";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

const FAQ_KEYS = ["book", "price", "cancel"] as const;

export type LoadedDirectory =
  | { status: "missing" }
  | {
      status: "ok";
      page: DirectoryPageData;
      canonicalPath: string;
      needsRedirect: boolean;
    };

const localeOf = (locale: string): Locale => (isLocale(locale) ? locale : "fr");

export async function loadDirectory(
  locale: string,
  cityParam: string,
  tradeSlug?: string,
): Promise<LoadedDirectory> {
  const lang = localeOf(locale);
  const slug = citySlug(cityParam);
  if (!slug) return { status: "missing" };
  const tradeId = tradeSlug === undefined ? null : tradeIdFromSlug(tradeSlug);
  if (tradeSlug !== undefined && !tradeId) return { status: "missing" };
  const canonicalPath = tradeId ? tradePath(lang, slug, tradeId) : cityPath(lang, slug);
  const requestedPath =
    tradeSlug !== undefined ? `/${lang}/${cityParam}/${tradeSlug}` : `/${lang}/${cityParam}`;
  const page = await fetchDirectoryPage(lang, slug, tradeId);
  if (!page) return { status: "missing" };
  return {
    status: "ok",
    page,
    canonicalPath,
    needsRedirect: requestedPath !== canonicalPath,
  };
}

const pathFor = (locale: Locale, city: string, tradeId: TradeId | null) =>
  tradeId ? tradePath(locale, city, tradeId) : cityPath(locale, city);

export async function directoryMetadata(
  locale: string,
  page: DirectoryPageData,
): Promise<Metadata> {
  const lang = localeOf(locale);
  const t = await getTranslations({ locale: lang, namespace: "directory" });
  const city = page.city.name;
  const tradeId = page.tradeId;
  const title = tradeId
    ? t("meta.tradeTitle", { trade: t(`trades.${tradeId}`), city })
    : t("meta.cityTitle", { city });
  const description = tradeId
    ? t("meta.tradeDescription", { trade: t(`tradeLower.${tradeId}`), city })
    : t("meta.cityDescription", { city });
  const canonical = pathFor(lang, page.city.slug, tradeId);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "fr-CA": pathFor("fr", page.city.slug, tradeId),
        "en-CA": pathFor("en", page.city.slug, tradeId),
        "x-default": pathFor("fr", page.city.slug, tradeId),
      },
    },
    ...(page.indexable ? {} : { robots: noIndexRobots }),
    openGraph: buildOpenGraph({
      title: `${title} | korí`,
      description,
      url: absoluteUrl(canonical),
      locale: ogLocale(lang),
    }),
    twitter: buildTwitter({ title: `${title} | korí`, description }),
  };
}

const formatRating = (locale: string, rating: number) =>
  new Intl.NumberFormat(locale === "en" ? "en-CA" : "fr-CA", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(rating);

export async function DirectoryView({
  locale,
  page,
}: {
  locale: string;
  page: DirectoryPageData;
}) {
  const lang = localeOf(locale);
  const t = await getTranslations({ locale: lang, namespace: "directory" });
  const city = page.city.name;
  const tradeId = page.tradeId;
  const title = tradeId
    ? t("meta.tradeTitle", { trade: t(`trades.${tradeId}`), city })
    : t("meta.cityTitle", { city });
  const intro = tradeId ? t(`intro.${tradeId}`, { city }) : t("intro.city", { city });
  const faqVars = tradeId
    ? { city, trade: t(`tradeLower.${tradeId}`) }
    : { city };
  const faqScope = tradeId ? "trade" : "city";
  const faqs = FAQ_KEYS.map((key) => ({
    question: t(`faq.${faqScope}.${key}.question`, faqVars),
    answer: t(`faq.${faqScope}.${key}.answer`, faqVars),
  }));
  const otherTrades = page.trades.filter((trade) => trade.indexable && trade.id !== tradeId);

  const breadcrumb = [
    { name: t("ui.home"), path: `/${lang}` },
    { name: city, path: cityPath(lang, page.city.slug) },
    ...(tradeId
      ? [{ name: t(`trades.${tradeId}`), path: tradePath(lang, page.city.slug, tradeId) }]
      : []),
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumb.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: title,
      numberOfItems: page.salons.length,
      itemListElement: page.salons.map((salon, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: salon.name,
        url: absoluteUrl(`/${lang}/salon/${salon.id}`),
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl py-8 font-[family-name:var(--font-geist-sans)]">
      <JsonLd data={structuredData} />
      <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
        <ol className="flex flex-wrap items-center gap-1">
          {breadcrumb.map((item, index) => (
            <li key={item.path} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden>/</span>}
              {index === breadcrumb.length - 1 ? (
                <span className="text-gray-800">{item.name}</span>
              ) : (
                <Link href={item.path} className="hover:text-gray-800">
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-gray-600">{intro}</p>
      <p className="mt-2 text-sm font-medium text-gray-500">
        {t("ui.count", { count: page.count })}
      </p>

      {otherTrades.length > 0 && (
        <nav aria-label={t("ui.otherTrades", { city })} className="mt-6 flex flex-wrap gap-2">
          {otherTrades.map((trade) => (
            <Link
              key={trade.id}
              href={tradePath(lang, page.city.slug, trade.id)}
              className="rounded-full border border-primary/20 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:border-primary/40"
            >
              {t(`trades.${trade.id}`)}
            </Link>
          ))}
        </nav>
      )}

      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {page.salons.map((salon) => (
          <li key={salon.id}>
            <Link
              href={`/${lang}/salon/${salon.id}`}
              className="flex h-full gap-4 rounded-2xl border border-gray-200 bg-white p-3 transition hover:border-primary/30"
            >
              {salon.photoUrl ? (
                <img
                  src={salon.photoUrl}
                  alt={salon.name}
                  className="h-24 w-24 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-[#F7F1E8] text-2xl font-semibold text-primary">
                  {salon.name.slice(0, 1)}
                </span>
              )}
              <span className="min-w-0 py-1">
                <span className="block truncate text-lg font-semibold text-gray-900">
                  {salon.name}
                </span>
                {salon.description && (
                  <span className="mt-1 line-clamp-2 block text-sm text-gray-600">
                    {salon.description}
                  </span>
                )}
                <span className="mt-2 block text-sm text-gray-500">
                  {salon.rating !== null && salon.reviewCount > 0
                    ? `★ ${formatRating(lang, salon.rating)} · ${t("ui.reviews", { count: salon.reviewCount })}`
                    : t("ui.newSalon")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-gray-900">{t("ui.questions")}</h2>
        <dl className="mt-4 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.question}>
              <dt className="font-medium text-gray-900">{faq.question}</dt>
              <dd className="mt-1 text-gray-600">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {page.cities.length > 0 && (
        <nav aria-label={t("ui.otherCities")} className="mt-12">
          <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-gray-500">
            {t("ui.otherCities")}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {page.cities.map((other) => (
              <li key={other.slug}>
                <Link href={cityPath(lang, other.slug)} className="text-gray-700 hover:text-gray-900">
                  {other.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
