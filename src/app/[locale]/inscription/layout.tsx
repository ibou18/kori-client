import { absoluteUrl, buildOpenGraph, buildTwitter } from "@/config/site";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { localizedAlternates, localizedPath, ogLocale } from "@/i18n/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("auth.meta.inscription");
  const title = t("title");
  const description = t("description");
  return {
    title,
    description,
    alternates: localizedAlternates(locale, "/inscription"),
    openGraph: buildOpenGraph({
      title: `${title} | korí`,
      description,
      url: absoluteUrl(localizedPath(locale, "/inscription")),
      locale: ogLocale(locale),
    }),
    twitter: buildTwitter({ title: `${title} | korí`, description }),
  };
}

export default function InscriptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
