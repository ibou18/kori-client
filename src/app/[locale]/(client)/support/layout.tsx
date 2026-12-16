import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, buildOpenGraph, buildTwitter } from "@/config/site";
import { localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { SUPPORT_FAQ_KEYS } from "./faqKeys";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("home.support.meta");
  const title = t("title");
  const description = t("description");
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/support"),
    openGraph: buildOpenGraph({
      title: `${title} | korí`,
      description,
      url: absoluteUrl(localizedPath(locale, "/support")),
      locale: ogLocale(locale),
    }),
    twitter: buildTwitter({ title: `${title} | korí`, description }),
  };
}

export default async function SupportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getTranslations("home.support.faq");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SUPPORT_FAQ_KEYS.map((key) => ({
      "@type": "Question",
      name: t(`${key}.question`),
      acceptedAnswer: { "@type": "Answer", text: t(`${key}.answer`) },
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      {children}
    </>
  );
}
