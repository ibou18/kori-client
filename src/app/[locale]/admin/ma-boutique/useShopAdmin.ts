"use client";

import {
  createProductApi,
  deleteProductApi,
  deleteProductPhotoApi,
  getSalonProductOrdersApi,
  getSalonProductsManageApi,
  updateProductApi,
  updateProductOrderStatusApi,
  uploadProductPhotoApi,
} from "@/app/data/services";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { photoErrorsMessage, type ShopTranslator } from "./productForm";
import type { AdminProduct, AdminProductOrder, ProductPayload } from "./types";

const PRODUCTS_KEY = "admin-salon-products";
const ORDERS_KEY = "admin-salon-product-orders";

/** errorCode serveur → clé `proShop.errors.*`. */
const ERROR_KEYS = {
  PRODUCT_INVALID_PRICE: "invalidPrice",
  PRODUCT_INVALID_STOCK: "invalidStock",
  PRODUCT_INVALID_SERVICES: "invalidServices",
  PRODUCT_PHOTO_TOO_LARGE: "photoTooLarge",
  PRODUCT_PHOTO_INVALID_TYPE: "photoInvalidType",
  PRODUCT_PHOTO_LIMIT_REACHED: "photoLimitReached",
  PRODUCT_ORDER_INVALID_STATUS: "orderInvalidStatus",
  PRODUCT_ORDER_NOT_CANCELLABLE: "orderNotCancellable",
  SALON_UPDATE_FORBIDDEN: "salonUpdateForbidden",
} as const;
type ErrorKey = (typeof ERROR_KEYS)[keyof typeof ERROR_KEYS];

/** Repli français quand aucun traducteur n'est fourni (appels existants). */
const FR_MESSAGES: Record<ErrorKey, string> = {
  invalidPrice: "Prix invalide : indiquez un montant supérieur à 0.",
  invalidStock: "Stock invalide : nombre entier positif.",
  invalidServices: "Une des prestations choisies n'appartient pas à votre salon.",
  photoTooLarge: "Photo trop lourde (5 Mo maximum).",
  photoInvalidType: "Format non accepté : PNG, JPG ou WebP.",
  photoLimitReached: "6 photos maximum par produit.",
  orderInvalidStatus: "Action impossible : la commande a changé de statut. Rechargez la page.",
  orderNotCancellable: "Commande déjà remise au client : elle ne peut plus être annulée ici.",
  salonUpdateForbidden: "Seul le propriétaire du salon peut gérer la boutique.",
};

/**
 * Erreur axios brute ou enrichie par handleError → message pour le pro.
 * `t` (namespace `proShop`) est facultatif : sans lui, messages en français.
 * Le `message` renvoyé par le serveur, lui, n'est pas traduit.
 */
export function adminErrorMessage(error: unknown, fallback?: string, t?: ShopTranslator): string {
  const e = error as {
    response?: { data?: Record<string, unknown> };
    errorDetails?: { responseData?: Record<string, unknown> };
  };
  const data = e?.errorDetails?.responseData ?? e?.response?.data;
  const code = data?.errorCode as string | undefined;
  const key = code && Object.prototype.hasOwnProperty.call(ERROR_KEYS, code) ? ERROR_KEYS[code as keyof typeof ERROR_KEYS] : undefined;
  const known = key ? (t ? t(`errors.${key}` as const) : FR_MESSAGES[key]) : undefined;
  return (
    known ||
    (data?.message as string | undefined) ||
    fallback ||
    (t ? t("errors.generic") : "Une erreur est survenue. Réessayez.")
  );
}

export function useAdminProducts(salonId: string) {
  return useQuery({
    queryKey: [PRODUCTS_KEY, salonId],
    queryFn: async () => {
      const res = await getSalonProductsManageApi(salonId);
      return res.data as { salesEnabled: boolean; products: AdminProduct[] };
    },
    enabled: !!salonId,
  });
}

export function useAdminProductOrders(salonId: string, status?: string) {
  return useQuery({
    queryKey: [ORDERS_KEY, salonId, status ?? "all"],
    queryFn: async () => (await getSalonProductOrdersApi(salonId, status)).data as AdminProductOrder[],
    enabled: !!salonId,
    refetchInterval: 60_000,
  });
}

export function useProductMutations(salonId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("proShop");
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY, salonId] });
    queryClient.invalidateQueries({ queryKey: ["salon-products", salonId] });
  };
  const onError = (error: unknown) => toast.error(adminErrorMessage(error, undefined, t));

  return {
    // Produit et photos en un seul envoi : produit refusé → aucune photo envoyée ;
    // photo refusée → produit enregistré quand même, la photo est signalée.
    create: useMutation({
      mutationFn: ({ data, files }: { data: ProductPayload; files?: File[] }) =>
        createProductApi(salonId, data, files),
      onSuccess: (res) => {
        refresh();
        const warning = photoErrorsMessage(res.data?.photoErrors ?? [], t);
        if (warning) toast.warning(warning, { duration: 8000 });
        else toast.success(t("toasts.productAdded"));
      },
      onError,
    }),
    update: useMutation({
      mutationFn: ({ id, data, files }: { id: string; data: Partial<ProductPayload>; files?: File[] }) =>
        updateProductApi(id, data, files),
      onSuccess: (res) => {
        refresh();
        const warning = photoErrorsMessage(res.data?.photoErrors ?? [], t);
        if (warning) toast.warning(warning, { duration: 8000 });
        else toast.success(t("toasts.productSaved"));
      },
      onError,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteProductApi(id),
      onSuccess: (res) => {
        refresh();
        toast.success(
          res.data?.deactivated
            ? t("toasts.productDeactivated")
            : t("toasts.productDeleted"),
        );
      },
      onError,
    }),
    uploadPhoto: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => uploadProductPhotoApi(id, file),
      onSuccess: refresh,
      onError,
    }),
    deletePhoto: useMutation({
      mutationFn: ({ id, photoId }: { id: string; photoId: string }) => deleteProductPhotoApi(id, photoId),
      onSuccess: refresh,
      onError,
    }),
  };
}

export function useOrderAction(salonId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("proShop");
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: "ready" | "picked-up" | "cancel" }) =>
      updateProductOrderStatusApi(id, action),
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY, salonId] });
      queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY, salonId] });
      toast.success(
        action === "ready"
          ? t("toasts.orderReady")
          : action === "picked-up"
            ? t("toasts.orderPickedUp")
            : t("toasts.orderCancelled"),
      );
    },
    onError: (error) => toast.error(adminErrorMessage(error, undefined, t)),
  });
}
