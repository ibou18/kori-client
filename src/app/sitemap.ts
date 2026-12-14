import { siteConfig } from "@/config/site";
import { defaultLocale, locales } from "@/i18n/config";
import { languageAlternates } from "@/i18n/seo";
import type { MetadataRoute } from "next";

type Route = {
  /** Chemin sans préfixe de langue (« » pour l'accueil). */
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  /** Page traduite : une entrée par langue, liées entre elles par hreflang. */
  translated: boolean;
};

const PUBLIC_ROUTES: Route[] = [
  { path: "", priority: 1, changeFrequency: "weekly", translated: true },
  { path: "/inscription", priority: 0.9, changeFrequency: "monthly", translated: true },
  { path: "/about", priority: 0.6, changeFrequency: "monthly", translated: false },
  { path: "/support", priority: 0.5, changeFrequency: "monthly", translated: true },
  // Textes légaux : en français seulement (traduction à faire valider).
  { path: "/terms/cgu-pro", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/cgu-client", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/cgv", priority: 0.3, changeFrequency: "yearly", translated: false },
  { path: "/terms/privacy-policy", priority: 0.3, changeFrequency: "yearly", translated: false },
  {
    path: "/terms/cancellation-policy",
    priority: 0.3,
    changeFrequency: "yearly",
    translated: false,
  },
];

const absolute = (path: string) => `${siteConfig.url}${path}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PUBLIC_ROUTES.flatMap(({ path, priority, changeFrequency, translated }) => {
    if (!translated) {
      return [{ url: absolute(`/${defaultLocale}${path}`), lastModified, changeFrequency, priority }];
    }
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([lang, p]) => [lang, absolute(p)]),
    );
    return locales.map((locale) => ({
      url: absolute(`/${locale}${path}`),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
    }));
  });
}
