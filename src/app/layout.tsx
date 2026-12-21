/* eslint-disable @typescript-eslint/no-explicit-any */
import { Analytics } from "@vercel/analytics/react";
import type { Metadata, Viewport } from "next";
import { buildOpenGraph, buildTwitter, siteConfig } from "@/config/site";
import Script from "next/script";
import localFont from "next/font/local";
import { Toaster } from "sonner";

import StyledComponentsRegistry from "@/lib/AntdRegistry";
import { authOptions } from "@/utils/authOptions";
import { getServerSession } from "next-auth";
import Providers from "./components/Providers";

import { LocaleProvider } from "@/lib/LocaleProvider";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { hreflang, ogLocale } from "@/i18n/seo";

import TanstackWrapperProvider from "@/lib/TanstackWrapperProvider";
import "./globals.css";

// Valeurs par défaut du site, dans la langue de la page : une page sans
// métadonnées propres (connexion, landing…) hérite de ce titre et de cette description.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("common.site");
  const title = t("title");
  const description = t("description");
  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: title,
      template: "%s | korí",
    },
    description,
    applicationName: siteConfig.name,
    keywords: siteConfig.keywords,
    authors: [{ name: siteConfig.legalName, url: siteConfig.url }],
    creator: siteConfig.legalName,
    publisher: siteConfig.legalName,
    formatDetection: { telephone: false, email: false, address: false },
    openGraph: buildOpenGraph({
      title,
      description,
      url: siteConfig.url,
      locale: ogLocale(locale),
    }),
    twitter: buildTwitter({ title, description }),
    // Bannière iOS Safari « Ouvrir dans l'app / Obtenir » sur les pages publiques
    itunes: { appId: siteConfig.appStoreId },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#2A3731",
};

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session: any = await getServerSession(authOptions);
  const locale = await getLocale();

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();

  return (
    <html lang={hreflang(locale)}>
      <NextIntlClientProvider messages={messages} locale={locale}>
        <LocaleProvider initialLocale={locale}>
          <body
            className={`${geistSans.variable} ${geistMono.variable} antialiased`}
            style={{ margin: "0 auto", backgroundColor: "#FEFCF9" }}
          >
            <TanstackWrapperProvider>
              <StyledComponentsRegistry>
                <Providers session={session}>
                  {/* Vercel Analytics n'existe que sur Vercel (/_vercel/insights). */}
                  {process.env.VERCEL === "1" && <Analytics />}
                  <Script
                    defer
                    src="https://wtrack.ca/script.js"
                    data-website-id="648503ff-36e1-4622-b736-05c51f7fd291"
                  />
                  {children}
                  <Toaster />
                </Providers>
              </StyledComponentsRegistry>
            </TanstackWrapperProvider>
          </body>
        </LocaleProvider>
      </NextIntlClientProvider>
    </html>
  );
}
