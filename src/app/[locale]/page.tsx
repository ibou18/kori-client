import HomePageClient from "@/app/components/HomePageClient";
import { LANDING_FAQ_KEYS } from "@/app/components/landing/faqData";
import { JsonLd } from "@/components/JsonLd";
import {
  absoluteUrl,
  buildOpenGraph,
  buildTwitter,
  siteConfig,
} from "@/config/site";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home.metadata");
  const title = t("title");
  const description = t("description");
  return {
    title: { absolute: `korí · ${title}` },
    description,
    // Le contenu de la landing n'existe qu'en français : /en pointe vers /fr.
    alternates: { canonical: "/fr" },
    openGraph: buildOpenGraph({
      title: `korí · ${title}`,
      description,
      url: absoluteUrl("/fr"),
    }),
    twitter: buildTwitter({ title: `korí · ${title}`, description }),
  };
}

const buildStructuredData = (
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
    sameAs: [siteConfig.appStoreUrl, siteConfig.googlePlayUrl],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: "fr-CA",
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
  const t = await getTranslations("home");
  // Même langue et mêmes textes que la FAQ affichée (composant Faq).
  const faqs = LANDING_FAQ_KEYS.map((key) => ({
    question: t(`faq.items.${key}.question`),
    answer: t(`faq.items.${key}.answer`),
  }));
  const structuredData = buildStructuredData(t("metadata.description"), faqs);

  return (
    <>
      <JsonLd data={structuredData} />
      <HomePageClient />
    </>
  );
}
