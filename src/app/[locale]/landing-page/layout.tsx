import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** Landing d'acquisition (publicités), doublon de /inscription : pages privées, exclues des moteurs de recherche. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta.landing");
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default function LandingPageLayout({ children }: { children: React.ReactNode }) {
  return children;
}
