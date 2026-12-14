"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  checkProductPhoto,
  EMPTY_PRODUCT_FORM,
  formToPayload,
  PRODUCT_PHOTO_MAX,
  productToForm,
  type ProductFormValues,
} from "./productForm";
import type { AdminProduct } from "./types";
import { useProductMutations } from "./useShopAdmin";

/** Photo choisie, pas encore envoyée : envoyée avec le produit à l'enregistrement. */
interface PendingPhoto {
  key: string;
  file: File;
  previewUrl: string;
}

const textareaClass =
  "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * Création / modification d'un produit, photos comprises, en un seul enregistrement.
 * Les photos choisies sont prévisualisées localement puis envoyées avec le produit :
 * si le produit est refusé, aucune photo n'est envoyée ; si une photo est refusée,
 * le produit est enregistré quand même et la photo est signalée.
 */
export function ProductFormDialog({
  salonId,
  open,
  onOpenChange,
  product,
  services,
}: {
  salonId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = création. Toujours la version fraîche (relue depuis la liste). */
  product: AdminProduct | null;
  services: { id: string; name: string }[];
}) {
  const { create, update, deletePhoto } = useProductMutations(salonId);
  const tShop = useTranslations("proShop");
  const t = useTranslations("proShop.form");
  const locale = useLocale();
  const [form, setForm] = useState<ProductFormValues>(EMPTY_PRODUCT_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ProductFormValues, string>>>({});
  const [pending, setPending] = useState<PendingPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const pendingRef = useRef<PendingPhoto[]>([]);
  pendingRef.current = pending;

  const productId = product?.id ?? null;

  const clearPending = () => {
    pendingRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPending([]);
  };

  // Réinitialise à l'ouverture (et seulement à l'ouverture : pas à chaque relecture de la liste).
  useEffect(() => {
    if (!open) return;
    setForm(product ? productToForm(product, locale === "en" ? "." : ",") : EMPTY_PRODUCT_FORM);
    setErrors({});
    setPhotoError(null);
    clearPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?.id]);

  // Libère les aperçus locaux au démontage.
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), []);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleService = (id: string) =>
    set(
      "recommendedServiceIds",
      form.recommendedServiceIds.includes(id)
        ? form.recommendedServiceIds.filter((s) => s !== id)
        : [...form.recommendedServiceIds, id],
    );

  const saving = create.isPending || update.isPending;

  const photos = product?.photos ?? [];
  const remainingSlots = PRODUCT_PHOTO_MAX - photos.length - pending.length;

  const addFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const accepted: PendingPhoto[] = [];
    const refused: string[] = [];
    for (const file of Array.from(fileList)) {
      if (accepted.length >= remainingSlots) {
        refused.push(t("photos.limit", { max: PRODUCT_PHOTO_MAX }));
        break;
      }
      const problem = checkProductPhoto(file, tShop);
      if (problem) {
        refused.push(problem);
        continue;
      }
      accepted.push({
        key: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    if (accepted.length) setPending((current) => [...current, ...accepted]);
    setPhotoError(refused.length ? refused.join(" ") : null);
  };

  const removePending = (key: string) =>
    setPending((current) => {
      const target = current.find((p) => p.key === key);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return current.filter((p) => p.key !== key);
    });

  const close = () => {
    clearPending();
    onOpenChange(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = formToPayload(form, tShop);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    const files = pending.map((p) => p.file);
    if (productId) {
      update.mutate({ id: productId, data: result.payload, files }, { onSuccess: close });
    } else {
      create.mutate({ data: result.payload, files }, { onSuccess: close });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{productId ? t("titleEdit") : t("titleCreate")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <form id="product-form" onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t("name.label")} htmlFor="p-name" error={errors.name}>
            <Input
              id="p-name"
              value={form.name}
              maxLength={120}
              onChange={(e) => set("name", e.target.value)}
              placeholder={t("name.placeholder")}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("price.label")} htmlFor="p-price" error={errors.price}>
              <Input
                id="p-price"
                inputMode="decimal"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                placeholder={t("price.placeholder")}
              />
            </Field>
            <Field label={t("size.label")} htmlFor="p-size" hint={t("size.hint")}>
              <Input id="p-size" value={form.size} maxLength={80} onChange={(e) => set("size", e.target.value)} />
            </Field>
          </div>

          <Field label={t("category.label")} htmlFor="p-category" hint={t("category.hint")}>
            <Input
              id="p-category"
              value={form.category}
              maxLength={80}
              onChange={(e) => set("category", e.target.value)}
            />
          </Field>

          <Field label={t("descriptionField.label")} htmlFor="p-description">
            <textarea
              id="p-description"
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className={textareaClass}
            />
          </Field>

          <Field label={t("tip.label")} htmlFor="p-tip" hint={t("tip.hint")}>
            <textarea
              id="p-tip"
              rows={2}
              maxLength={2000}
              value={form.tip}
              onChange={(e) => set("tip", e.target.value)}
              placeholder={t("tip.placeholder")}
              className={textareaClass}
            />
          </Field>

          <div className="flex flex-col gap-2 rounded-lg border p-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.trackStock}
                onChange={(e) => set("trackStock", e.target.checked)}
                className="size-4"
              />
              {t("stock.track")}
            </label>
            {form.trackStock ? (
              <Field label={t("stock.label")} htmlFor="p-stock" error={errors.stock}>
                <Input
                  id="p-stock"
                  type="number"
                  min={0}
                  value={form.stock}
                  onChange={(e) => set("stock", e.target.value)}
                  className="w-32"
                />
              </Field>
            ) : (
              <p className="text-xs text-muted-foreground">{t("stock.untracked")}</p>
            )}
          </div>

          {services.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-medium">{t("services.legend")}</legend>
              <p className="text-xs text-muted-foreground">{t("services.hint")}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {services.map((service) => {
                  const checked = form.recommendedServiceIds.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleService(service.id)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        checked ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                      )}
                    >
                      {service.name}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="size-4"
            />
            {t("isActive")}
          </label>
        </form>

        <div className="flex flex-col gap-2 border-t pt-4">
          <p className="text-sm font-medium">{t("photos.title")}</p>
          <div className="flex flex-wrap gap-2">
            {photos.map((photo) => (
              <div key={photo.id} className="relative size-20 overflow-hidden rounded-lg border bg-muted">
                <Image src={photo.url} alt="" fill sizes="80px" className="object-cover" />
                {photo.isMain && (
                  <span className="absolute left-1 top-1 rounded bg-black/70 p-0.5 text-white" title={t("photos.main")}>
                    <Star className="size-3" />
                  </span>
                )}
                <button
                  type="button"
                  aria-label={t("photos.delete")}
                  disabled={deletePhoto.isPending || saving}
                  onClick={() => productId && deletePhoto.mutate({ id: productId, photoId: photo.id })}
                  className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/70 text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            {pending.map((p, i) => (
              <div key={p.key} className="relative size-20 overflow-hidden rounded-lg border border-dashed bg-muted">
                {/* Aperçu local (blob:) : next/image ne l'optimise pas. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.previewUrl} alt="" className="size-full object-cover" />
                {photos.length === 0 && i === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-black/70 p-0.5 text-white" title={t("photos.main")}>
                    <Star className="size-3" />
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[10px] font-medium text-white">
                  {saving ? t("photos.sending") : t("photos.toSave")}
                </span>
                {!saving && (
                  <button
                    type="button"
                    aria-label={t("photos.removePending")}
                    onClick={() => removePending(p.key)}
                    className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/70 text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
            {remainingSlots > 0 && (
              <label
                aria-label={t("photos.add")}
                aria-disabled={saving}
                className={cn(
                  "grid size-20 cursor-pointer place-items-center rounded-lg border border-dashed text-muted-foreground hover:bg-accent focus-within:ring-2 focus-within:ring-ring",
                  saving && "pointer-events-none opacity-60",
                )}
              >
                <ImagePlus className="size-5" />
                {/* sr-only (et non display:none) : le clic sur le label ouvre le sélecteur dans tous les navigateurs. */}
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={saving}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
          {photoError ? (
            <p className="text-xs text-red-600">{photoError}</p>
          ) : (
            <p className="text-xs text-muted-foreground">{t("photos.hint", { max: PRODUCT_PHOTO_MAX })}</p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="product-form" disabled={saving}>
            {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
            {saving
              ? pending.length
                ? t("savingWithPhotos", { count: pending.length })
                : t("saving")
              : productId
                ? t("save")
                : t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
