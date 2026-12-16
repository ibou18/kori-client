import { directoryMetadata, DirectoryView, loadDirectory } from "./DirectoryView";
import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";

type Params = Promise<{ locale: string; city: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, city } = await params;
  const loaded = await loadDirectory(locale, city);
  if (loaded.status !== "ok") {
    const t = await getTranslations({ locale, namespace: "directory" });
    return { title: t("meta.fallbackTitle"), robots: noIndexRobots };
  }
  return directoryMetadata(locale, loaded.page);
}

export default async function CityDirectoryPage({ params }: { params: Params }) {
  const { locale, city } = await params;
  const loaded = await loadDirectory(locale, city);
  if (loaded.status === "missing") notFound();
  if (loaded.needsRedirect) redirect(loaded.canonicalPath);
  return <DirectoryView locale={locale} page={loaded.page} />;
}
