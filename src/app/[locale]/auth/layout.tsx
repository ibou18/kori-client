import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** Authentification : pages privées, exclues des moteurs de recherche. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.meta.signin");
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
