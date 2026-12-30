"use client";

import { siteConfig } from "@/config/site";
import { computePlatformFeeDollars } from "@/app/[locale]/salon/[id]/components/web-booking/pricing";
import { formatDollars } from "@/app/[locale]/salon/[id]/shop/format";
import { useSalonPublic } from "@/app/[locale]/salon/[id]/shop/useSalonPublic";
import { SalonThemeProvider } from "@/app/[locale]/salon/[id]/theme/SalonThemeProvider";
import { calculateTaxesApi, getSalonServiceByIdApi } from "@/app/data/services";
import { useGetPlatformConfig } from "@/app/data/hooks";
import { Download, Globe, Loader2, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";

interface ServiceData {
  id: string;
  name: string;
  description?: string;
  particularities?: string;
  photos?: Array<{ url: string; alt?: string }>;
  options?: Array<{
    id: string;
    name: string;
    price: number;
    discountPrice?: number;
  }>;
  duration?: number;
  availableLocations?: string[];
  homeTravelFeeDollars?: number;
  salon?: {
    id: string;
    name: string;
  };
  salonId?: string;
}

export default function ServiceSharePage() {
  const params = useParams();
  const router = useRouter();
  const salonId = params.salonId as string;
  const serviceId = params.serviceId as string;
  const locale = (params.locale as string) || "fr";
  const t = useTranslations("salon.servicePage");
  const { theme } = useSalonPublic(salonId);

  const [service, setService] = useState<ServiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"notFound" | "loadError" | null>(null);
  const [taxOnFee, setTaxOnFee] = useState<number | null>(null);
  const [taxLoading, setTaxLoading] = useState(false);
  const { data: platformConfigData } = useGetPlatformConfig();
  const bookingFeeRate =
    platformConfigData?.data?.defaultCommissionRate ??
    platformConfigData?.defaultCommissionRate ??
    0.06;

  const getDeepLink = () => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const deepLinkParam = urlParams.get("deepLink");
      if (deepLinkParam) {
        return decodeURIComponent(deepLinkParam);
      }
    }
    return `kori://booking/service-selected?id=${salonId}&serviceId=${serviceId}`;
  };

  useEffect(() => {
    const fetchService = async () => {
      try {
        setLoading(true);
        const result = await getSalonServiceByIdApi(salonId, serviceId);
        if (result?.success && result?.data) {
          setService(result.data);
        } else {
          setError("notFound");
        }
      } catch {
        setError("loadError");
      } finally {
        setLoading(false);
      }
    };

    if (salonId && serviceId) {
      fetchService();
    }
  }, [salonId, serviceId]);

  const getUserPlatform = () => {
    if (typeof window === "undefined") return "desktop";
    const ua = navigator.userAgent || navigator.vendor || (window as any).opera;
    if (/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream) return "ios";
    if (/android/i.test(ua)) return "android";
    return "desktop";
  };

  const handleOpenApp = () => {
    if (typeof window === "undefined") return;
    const platform = getUserPlatform();
    const deepLink = getDeepLink();

    if (platform === "ios") {
      window.location.href = deepLink;
    } else if (platform === "android") {
      const iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = deepLink;
      document.body.appendChild(iframe);
      setTimeout(() => document.body.removeChild(iframe), 1000);
    } else {
      const link = document.createElement("a");
      link.href = deepLink;
      link.click();
    }

    const fallback = setTimeout(() => {
      if (platform === "ios") window.location.href = siteConfig.appStoreUrl;
      else if (platform === "android")
        window.location.href = siteConfig.googlePlayUrl;
      else window.location.href = `/${locale}#telecharger`;
    }, 2000);
    window.addEventListener("blur", () => clearTimeout(fallback), {
      once: true,
    });
  };

  const handleDownload = () => {
    const platform = getUserPlatform();
    if (platform === "ios") window.location.href = siteConfig.appStoreUrl;
    else if (platform === "android")
      window.location.href = siteConfig.googlePlayUrl;
    else window.location.href = `/${locale}#telecharger`;
  };

  const getMinPrice = () => {
    if (!service?.options || service.options.length === 0) return null;
    if (service.options.length === 1)
      return service.options[0].discountPrice || service.options[0].price;
    return Math.min(...service.options.map((o) => o.discountPrice || o.price));
  };

  const minPrice = getMinPrice();
  const province = "QC";
  const feePercentLabel = Math.round(bookingFeeRate * 100);

  const platformFee = useMemo(() => {
    if (minPrice === null) return null;
    return computePlatformFeeDollars(minPrice, bookingFeeRate);
  }, [minPrice, bookingFeeRate]);

  useEffect(() => {
    if (platformFee === null) {
      setTaxOnFee(null);
      return;
    }
    let cancelled = false;
    setTaxOnFee(null);
    setTaxLoading(true);
    (async () => {
      try {
        const res = await calculateTaxesApi({
          amount: platformFee,
          province,
        });
        const t = res?.data?.taxes?.totalTax;
        if (!cancelled) {
          setTaxOnFee(typeof t === "number" ? t : 0);
        }
      } catch {
        if (!cancelled) setTaxOnFee(0);
      } finally {
        if (!cancelled) setTaxLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [platformFee, province]);

  const totalAcompteEnLigne =
    platformFee !== null && taxOnFee !== null ? platformFee + taxOnFee : null;
  const totalGlobal =
    minPrice !== null && platformFee !== null && taxOnFee !== null
      ? minPrice + platformFee + taxOnFee
      : null;

  const salonPageHref = `/${locale}/salon/${salonId}`;

  const handleBackToSalon = () => {
    router.push(salonPageHref);
  };

  if (loading) {
    return (
      <div data-salon-page className="flex min-h-screen items-center justify-center p-4">
        <div className="p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-site-accent mx-auto mb-4" />
          <p className="text-site-fg-2">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <SalonThemeProvider theme={theme} className="-mx-4 -mb-12 -mt-4 flex min-h-screen flex-col lg:-mx-8">
        <header className="border-b border-site-border">
          <div className="mx-auto flex h-14 max-w-lg items-center px-4">
            <Link
              href={salonPageHref}
              className="text-sm font-medium text-site-accent hover:underline"
            >
              ← {t("backToSalon")}
            </Link>
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="bg-site-surface-2 rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
            <div className="text-6xl mb-4">😕</div>
            <h1 className="text-2xl font-bold text-site-fg mb-2">
              {t("notFound")}
            </h1>
            <p className="text-site-fg-2 mb-6">
              {error ? t(error) : t("notFoundDescription")}
            </p>
            <button
              onClick={handleBackToSalon}
              className="bg-site-accent text-site-on-accent px-6 py-3 rounded-xl font-semibold transition-opacity hover:opacity-90 w-full sm:w-auto"
            >
              {t("backToSalon")}
            </button>
          </div>
        </div>
      </SalonThemeProvider>
    );
  }

  return (
    <SalonThemeProvider theme={theme} className="-mx-4 -mb-12 -mt-4 min-h-screen pb-10 lg:-mx-8">
      <header className="border-b border-site-border">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-3 px-4">
          <Link
            href={salonPageHref}
            className="text-sm font-medium text-site-accent hover:underline min-w-0 truncate block max-w-full"
            title={service.salon?.name}
          >
            ← {service.salon?.name ?? t("backToSalon")}
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl px-4 pt-4">
        <article className="overflow-hidden rounded-3xl bg-site-bg shadow-sm border border-site-border">
          {service.photos && service.photos.length > 0 && (
            <div className="relative w-full aspect-[16/10] bg-site-media">
              <Image
                src={service.photos[0].url}
                alt={service.name}
                fill
                className="object-cover"
                sizes="(max-width: 512px) 100vw, 512px"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
            </div>
          )}

          <div className="p-6">
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-site-fg mb-1">
                {service.name}
              </h1>
              {service.salon?.name && (
                <p className="text-sm text-site-muted mb-3">
                  {service.salon.name}
                </p>
              )}

              {minPrice !== null && platformFee !== null && (
                <div className="mx-auto w-full max-w-xs rounded-xl border border-site-border bg-site-surface-2 p-3 text-left text-sm text-site-fg">
                  <div className="flex justify-between gap-2">
                    <span className="text-site-fg-2">{t("service")}</span>
                    <span className="font-medium tabular-nums">
                      {formatDollars(minPrice, locale)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex justify-between gap-2">
                    <span className="text-site-fg-2">
                      {t("feesAndTaxes")}
                    </span>
                    {taxLoading ? (
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin text-site-muted"
                        aria-label={t("calculating")}
                      />
                    ) : totalAcompteEnLigne !== null ? (
                      <span className="font-medium tabular-nums">
                        {formatDollars(totalAcompteEnLigne, locale)}
                      </span>
                    ) : (
                      <span className="text-site-muted">—</span>
                    )}
                  </div>
                  {totalGlobal !== null && (
                    <div className="mt-1.5 flex justify-between gap-2  text-site-fg">
                      <span>{t("total")}</span>
                      <span className="font-semibold tabular-nums">
                        {formatDollars(totalGlobal, locale)}
                      </span>
                    </div>
                  )}
                  <div className="my-2 h-[1px] bg-site-border" />
                  {totalGlobal !== null && (
                    <div className="mt-1.5 flex justify-between gap-2 font-semibold text-site-fg">
                      <span>{t("payNow", { percent: feePercentLabel })}</span>
                      <span className="tabular-nums text-site-accent">
                        {formatDollars(totalAcompteEnLigne ?? 0, locale)}
                      </span>
                    </div>
                  )}

                  <p className="mt-2 text-[10px] leading-snug text-site-muted">
                    {t("paymentNote")}
                  </p>
                </div>
              )}

              {service.duration && (
                <p className="mt-3 text-center text-sm text-site-muted">
                  {t("duration", { hours: Math.round(service.duration / 60) })}
                </p>
              )}
            </div>

            {service.options &&
              service.options.length > 0 &&
              minPrice !== null && (
                <Link
                  href={`/${locale}/service/${salonId}/${serviceId}/reservation`}
                  className="w-full bg-site-accent text-site-on-accent px-6 py-4 rounded-xl font-bold text-lg shadow-lg transition-all hover:opacity-90 flex items-center justify-center gap-3 mb-3"
                >
                  <Globe className="w-5 h-5" />
                  {t("bookOnline")}
                </Link>
              )}

            {/* <button
              type="button"
              onClick={handleOpenApp}
              className="w-full border-2 border-site-accent bg-white text-site-accent px-6 py-3 rounded-xl font-semibold transition-colors hover:bg-[#F0F4F1] flex items-center justify-center gap-2 mb-4"
            >
              <Smartphone className="w-6 h-6" />
              Ouvrir dans l&apos;app Korí
            </button> */}

            <button
              type="button"
              onClick={handleDownload}
              className="w-full bg-site-surface text-site-fg px-6 py-3 rounded-xl font-semibold hover:bg-site-accent-soft transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              {t("downloadApp")}
            </button>

            <p className="text-xs text-center text-site-muted mt-4">
              {t("bookHint")}
            </p>
          </div>
        </article>
      </div>
    </SalonThemeProvider>
  );
}
