"use client";

import { ChevronDown, Clock } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ServicePhotoLightbox } from "../components/ServicePhotoLightbox";
import { getServiceDurationMinutes } from "../components/web-booking/pricing";
import { formatDollars } from "../shop/format";
import type { PublicService } from "../types";

type Translate = ReturnType<typeof useTranslations<"salon.services">>;

const formatDuration = (minutes: number, t: Translate) => {
  if (minutes < 60) return t("durationMinutes", { minutes });
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0
    ? t("durationHours", { hours: h })
    : t("durationHoursMinutes", { hours: h, minutes: String(m).padStart(2, "0") });
};

/**
 * Onglet Prestations (maquette) : pastilles de catégories, puis une liste par
 * catégorie. Chaque ligne : vignette, nom, description sur deux lignes, durée et
 * prix, bouton « Réserver ». Un clic sur le texte déplie la ligne : description
 * complète, particularités et prix par formule.
 */
export function SalonServices({
  services,
  onBookService,
  disabled = false,
}: {
  services: PublicService[];
  onBookService: (service: PublicService) => void;
  /** Mode aperçu : les boutons restent visibles mais inertes. */
  disabled?: boolean;
}) {
  const t = useTranslations("salon.services");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [lightboxService, setLightboxService] = useState<PublicService | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const categories = useMemo(
    () =>
      Array.from(
        new Map(services.filter((s) => s.category).map((s) => [s.category!.id, s.category!])).values(),
      ),
    [services],
  );

  const groups = useMemo(() => {
    const visible = services.filter((s) => !selectedCategoryId || s.categoryId === selectedCategoryId);
    const byCat = new Map<string, { name: string; items: PublicService[] }>();
    for (const s of visible) {
      const key = s.category?.id ?? "__none";
      const name = s.category?.name ?? t("otherCategory");
      if (!byCat.has(key)) byCat.set(key, { name, items: [] });
      byCat.get(key)!.items.push(s);
    }
    return Array.from(byCat.entries());
  }, [services, selectedCategoryId, t]);

  if (services.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-site-muted">
        {t("empty")}
      </p>
    );
  }

  return (
    <>
      {categories.length > 1 && (
        <nav
          aria-label={t("categoriesAria")}
          className="scrollbar-hide flex gap-2 overflow-x-auto px-5 pb-1 pt-4"
        >
          {[{ id: null as string | null, name: t("all") }, ...categories].map((category) => {
            const active = selectedCategoryId === category.id;
            return (
              <button
                key={category.id ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategoryId(category.id)}
                className={cn(
                  "flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm transition-colors",
                  active
                    ? "bg-site-accent font-semibold text-site-on-accent"
                    : "border border-site-chip-border font-medium text-site-fg hover:bg-site-surface",
                )}
              >
                {category.name}
              </button>
            );
          })}
        </nav>
      )}

      <div className="flex flex-col gap-7 px-5 pb-8 pt-4">
        <h2
          className="font-site-display text-2xl font-bold tracking-[-0.3px]"
          style={{ textTransform: "var(--site-display-transform)" as never }}
        >
          {t("title")}
        </h2>
        {groups.map(([key, group]) => (
          <section key={key} className="flex flex-col [&:last-child>div:last-child]:border-b-0">
            {(groups.length > 1 || categories.length > 0) && (
              <h3 className="mb-1 text-[13px] font-semibold uppercase tracking-[1px] text-site-muted">{group.name}</h3>
            )}
            {group.items.map((service) => (
              <ServiceRow
                key={service.id}
                service={service}
                disabled={disabled}
                onBook={() => onBookService(service)}
                onOpenPhoto={() => {
                  setLightboxService(service);
                  setLightboxOpen(true);
                }}
              />
            ))}
          </section>
        ))}
      </div>

      <ServicePhotoLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photos={lightboxService?.photos?.filter((photo) => photo.url) ?? []}
        title={lightboxService?.name ?? ""}
      />
    </>
  );
}

function ServiceRow({
  service,
  disabled,
  onBook,
  onOpenPhoto,
}: {
  service: PublicService;
  disabled: boolean;
  onBook: () => void;
  onOpenPhoto: () => void;
}) {
  const t = useTranslations("salon.services");
  const locale = useLocale();
  const price = (v: number) => formatDollars(v, locale);
  const [open, setOpen] = useState(false);
  const opts = service.options ?? [];
  const effective = (o: (typeof opts)[number]) => o.discountPrice ?? o.price;
  const prices = opts.map(effective);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const hasSizes = opts.length > 1;
  const single = opts.length === 1 ? opts[0] : null;
  const singleDiscounted = !!single && single.discountPrice != null && single.discountPrice < single.price;
  const duration = service.duration ? formatDuration(getServiceDurationMinutes(service.duration), t) : null;
  const description = service.description?.trim();
  const photo = service.photos?.find((p) => p.url);
  const particularities = service.particularities?.trim();
  const detailsId = `service-details-${service.id}`;

  // Description coupée à deux lignes ? Sinon, inutile de proposer de la déplier.
  const descriptionRef = useRef<HTMLSpanElement>(null);
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    const el = descriptionRef.current;
    if (!el || open) return;
    const measure = () => setTruncated(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [description, open]);
  const expandable = hasSizes || truncated || !!particularities;

  return (
    <div className="flex flex-col border-b border-site-border py-3.5">
      <div className="flex items-center gap-3.5">
      {photo ? (
        <button
          type="button"
          onClick={onOpenPhoto}
          aria-label={t("enlargePhoto", { name: service.name })}
          className="relative size-16 shrink-0 cursor-zoom-in overflow-hidden rounded-xl bg-site-media"
        >
          <Image src={photo.url} alt="" fill sizes="64px" className="object-cover" />
        </button>
      ) : (
        <div aria-hidden className="size-16 shrink-0 rounded-xl bg-site-media" />
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={!expandable}
        aria-expanded={expandable ? open : undefined}
        aria-controls={expandable && open ? detailsId : undefined}
        className="flex min-w-0 flex-1 flex-col gap-[3px] text-left"
      >
        <span className="text-[15px] font-semibold uppercase leading-[1.3] tracking-[0.2px]">{service.name}</span>
        {description && (
          <span
            ref={descriptionRef}
            className={cn(
              "text-[13px] leading-[1.4] text-site-muted",
              open ? "whitespace-pre-line" : "line-clamp-2",
            )}
          >
            {description}
          </span>
        )}
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-site-muted">
          {duration && (
            <>
              <Clock className="size-3.5" />
              {duration}
              <span>·</span>
            </>
          )}
          {single ? (
            <>
              {singleDiscounted && <s>{price(single.price)}</s>}
              <strong className="text-sm text-site-fg">{price(effective(single))}</strong>
            </>
          ) : minPrice !== null ? (
            <strong className="text-sm text-site-fg">{t("fromPrice", { price: price(minPrice) })}</strong>
          ) : null}
        </span>
        {expandable && (
          <span className="mt-0.5 flex items-center gap-0.5 text-xs font-semibold text-site-fg-2">
            {open ? t("hideDetails") : hasSizes ? t("showOptions") : t("showDetails")}
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} strokeWidth={2.2} />
          </span>
        )}
      </button>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onBook}
          aria-disabled={disabled}
          aria-label={t("bookAria", { name: service.name })}
          className="flex h-9 items-center justify-center rounded-full border border-site-accent bg-site-bg px-3 text-[13px] font-semibold text-site-accent transition-colors hover:bg-site-accent hover:text-site-on-accent"
        >
          {t("book")}
        </button>
      </div>
      </div>

      {expandable && open && (
        <div id={detailsId} className="flex flex-col gap-3 pl-[78px] empty:hidden">
          {particularities && (
            <div className="mt-3 rounded-xl bg-site-surface px-3.5 py-3 text-[13px] leading-[1.5]">
              <p className="font-semibold text-site-fg">{t("particularities")}</p>
              <p className="mt-0.5 whitespace-pre-line text-site-fg-2">{particularities}</p>
            </div>
          )}
          {hasSizes && (
            <ul aria-label={t("pricesByOption")} className="mt-2 flex flex-col">
              {opts.map((o, i) => {
                const discounted = o.discountPrice != null && o.discountPrice < o.price;
                return (
                  <li key={o.id} className="flex min-h-[28px] items-center gap-3 border-t border-site-border text-[13px]">
                    <span className="min-w-0 flex-1">{o.name?.trim() || t("optionFallback", { index: i + 1 })}</span>
                    {discounted && <s className="shrink-0 text-site-muted">{price(o.price)}</s>}
                    <span className="shrink-0 font-semibold tabular-nums">{price(effective(o))}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
