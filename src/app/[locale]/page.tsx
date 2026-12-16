import HomePageClient from "@/app/components/HomePageClient";
import { fetchDirectoryIndex } from "@/lib/directory";
import { LANDING_FAQ_KEYS } from "@/app/components/landing/faqData";
import { JsonLd } from "@/components/JsonLd";
import {
  absoluteUrl,
  buildOpenGraph,
  buildTwitter,
  siteConfig,
} from "@/config/site";
import { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { hreflang, localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("home.metadata");
  const title = t("title");
  const description = t("description");
  return {
    title: { absolute: `korí · ${title}` },
    description,
    alternates: localizedAlternates(locale),
    openGraph: buildOpenGraph({
      title: `korí · ${title}`,
      description,
      url: absoluteUrl(localizedPath(locale)),
      locale: ogLocale(locale),
    }),
    twitter: buildTwitter({ title: `korí · ${title}`, description }),
  };
}

const buildStructuredData = (
  locale: string,
  description: string,
  faqs: { question: string; answer: string }[],
) => [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    legalName: siteConfig.legalName,
    url: siteConfig.url,
    logo: absoluteUrl("/icon.png"),
    email: siteConfig.email,
    areaServed: { "@type": "Country", name: "Canada" },
    contactPoint: {
      "@type": "ContactPoint",
      email: siteConfig.email,
      contactType: "customer support",
      availableLanguage: ["French", "English"],
      areaServed: "CA",
    },
    sameAs: [siteConfig.appStoreUrl, siteConfig.googlePlayUrl],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: hreflang(locale),
    publisher: { "@id": `${siteConfig.url}/#organization` },
  },
  {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: "korí",
    operatingSystem: "iOS, Android",
    applicationCategory: "LifestyleApplication",
    description,
    downloadUrl: [siteConfig.appStoreUrl, siteConfig.googlePlayUrl],
    offers: { "@type": "Offer", price: "0", priceCurrency: "CAD" },
    publisher: { "@id": `${siteConfig.url}/#organization` },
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

export default async function HomePage() {
  const locale = await getLocale();
  const t = await getTranslations("home");
  // Même langue et mêmes textes que la FAQ affichée (composant Faq).
  const faqs = LANDING_FAQ_KEYS.map((key) => ({
    question: t(`faq.items.${key}.question`),
    answer: t(`faq.items.${key}.answer`),
  }));
  const structuredData = buildStructuredData(locale, t("metadata.description"), faqs);
  const cities = (await fetchDirectoryIndex(locale))
    .filter((city) => city.indexable)
    .map(({ slug, name }) => ({ slug, name }));

  return (
    <>
      <JsonLd data={structuredData} />
      <HomePageClient cities={cities} />
    </>
  );
}
