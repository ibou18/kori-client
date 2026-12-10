import { absoluteUrl, buildOpenGraph, buildTwitter } from "@/config/site";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta.inscription");
  const title = t("title");
  const description = t("description");
  return {
    title,
    description,
    alternates: { canonical: "/fr/inscription" },
    openGraph: buildOpenGraph({
      title: `${title} | korí`,
      description,
      url: absoluteUrl("/fr/inscription"),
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
