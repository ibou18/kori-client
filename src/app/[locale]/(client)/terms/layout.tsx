import { legalPageMetadata } from "@/config/site";
import type { Metadata } from "next";

/** Doublon de /terms/cgv : canonique vers la page indexée, sans entrer dans l'index. */
export const metadata: Metadata = legalPageMetadata(
  "Conditions générales de vente",
  "/terms/cgv",
  "Conditions générales de vente des réservations et paiements effectués sur korí.",
  false,
);

export default function TermsIndexLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
