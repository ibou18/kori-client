"use client";

import { useGetSalons } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  readSalonListContext,
  saveSalonListContext,
  type SalonListContext,
} from "../salonListContext";

const idsOf = (data: any): string[] =>
  ((data?.data ?? []) as Array<{ id: string }>).map((s) => s.id);

/**
 * Salon précédent / suivant de la liste admin, dans l'ordre et avec les filtres
 * de la liste d'où vient la fiche. Flèches ← → du clavier aussi. Au bord d'une
 * page, la page voisine est chargée pour enchaîner sans revenir à la liste.
 * Sans contexte (fiche ouverte par un lien direct) : rien n'est affiché.
 */
export function SalonPrevNext({ salonId }: { salonId: string }) {
  const t = useTranslations("proSalon.salonDetail.navigation");
  const router = useRouter();
  const [ctx, setCtx] = useState<SalonListContext | null>(null);

  useEffect(() => {
    setCtx(readSalonListContext());
  }, [salonId]);

  const index = ctx ? ctx.ids.indexOf(salonId) : -1;
  const limit = ctx?.params.limit ?? 0;
  const offset = ctx?.params.offset ?? 0;
  const needPrevPage = !!ctx && index === 0 && offset > 0;
  const needNextPage =
    !!ctx && index === ctx.ids.length - 1 && offset + ctx.ids.length < ctx.total;

  // Pages voisines, seulement au bord de la page en cours.
  const prevParams = useMemo(
    () => (ctx ? { ...ctx.params, offset: Math.max(0, offset - limit) } : undefined),
    [ctx, offset, limit],
  );
  const nextParams = useMemo(
    () => (ctx ? { ...ctx.params, offset: offset + limit } : undefined),
    [ctx, offset, limit],
  );
  const prevPage = useGetSalons(needPrevPage ? prevParams : undefined, { enabled: needPrevPage });
  const nextPage = useGetSalons(needNextPage ? nextParams : undefined, { enabled: needNextPage });

  const target = useMemo(() => {
    if (!ctx || index === -1) return { prev: null, next: null };
    const prev =
      index > 0
        ? { id: ctx.ids[index - 1], page: null }
        : needPrevPage && idsOf(prevPage.data).length
          ? { id: idsOf(prevPage.data).at(-1)!, page: { params: prevParams!, ids: idsOf(prevPage.data) } }
          : null;
    const next =
      index < ctx.ids.length - 1
        ? { id: ctx.ids[index + 1], page: null }
        : needNextPage && idsOf(nextPage.data).length
          ? { id: idsOf(nextPage.data)[0], page: { params: nextParams!, ids: idsOf(nextPage.data) } }
          : null;
    return { prev, next };
  }, [ctx, index, needPrevPage, needNextPage, prevPage.data, nextPage.data, prevParams, nextParams]);

  const go = useCallback(
    (to: { id: string; page: { params: SalonListContext["params"]; ids: string[] } | null } | null) => {
      if (!to || !ctx) return;
      if (to.page) {
        // On change de page : la liste reviendra sur cette page.
        const query = new URLSearchParams(ctx.listQuery);
        const page = Math.floor(to.page.params.offset / limit) + 1;
        if (page > 1) query.set("page", String(page));
        else query.delete("page");
        saveSalonListContext({ ...ctx, params: to.page.params, ids: to.page.ids, listQuery: query.toString() });
      }
      router.push(`/admin/salons/${to.id}`);
    },
    [ctx, limit, router],
  );

  // Flèches du clavier, hors saisie.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowLeft") go(target.prev);
      if (e.key === "ArrowRight") go(target.next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, target]);

  if (!ctx || index === -1) return null;

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="sm"
        className="px-2"
        onClick={() => go(target.prev)}
        disabled={!target.prev}
        aria-label={t("previous")}
        title={`${t("previous")} (←)`}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-slate-500">
        {t("position", { current: offset + index + 1, total: ctx.total })}
      </span>
      <Button
        variant="outline"
        size="sm"
        className="px-2"
        onClick={() => go(target.next)}
        disabled={!target.next}
        aria-label={t("next")}
        title={`${t("next")} (→)`}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** Lien de retour vers la liste, à la page et avec les filtres d'origine. */
export function salonListHref(): string {
  const ctx = readSalonListContext();
  return ctx?.listQuery ? `/admin/salons?${ctx.listQuery}` : "/admin/salons";
}
