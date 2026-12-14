import type { useTranslations } from "next-intl";

/** Traducteur du namespace `booking`, tel que renvoyé par `useTranslations("booking")`. */
export type BookingTranslator = ReturnType<typeof useTranslations<"booking">>;
