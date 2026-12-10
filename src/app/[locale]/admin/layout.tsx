import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** Back-office : pages privées, exclues des moteurs de recherche. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pro");
  return {
    title: t("metadata.title"),
    robots: { index: false, follow: false },
  };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
