import { absoluteUrl, buildOpenGraph, buildTwitter } from "@/config/site";
import { localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("home.privacy.meta");
  const title = t("title");
  const description = t("description");
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/terms/privacy-policy"),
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
