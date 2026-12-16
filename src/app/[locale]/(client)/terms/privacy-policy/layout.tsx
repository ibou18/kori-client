import { absoluteUrl, buildOpenGraph, buildTwitter, indexRobots } from "@/config/site";
import { localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

/**
 * La page est traduite, donc les alternates suivent la langue.
 * `robots` remplace celui du layout parent (`/terms`), qui est en noindex :
 * un objet partiel laisserait Googlebot indexer quand même, ou l'inverse.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("home.privacy.meta");
  const title = t("title");
  const description = t("description");
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/terms/privacy-policy"),
    robots: indexRobots,
    openGraph: buildOpenGraph({
      title: `${title} | korí`,
      description,
      url: absoluteUrl(localizedPath(locale, "/terms/privacy-policy")),
      locale: ogLocale(locale),
    }),
    twitter: buildTwitter({ title: `${title} | korí`, description }),
  };
}

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
