import { legalPageMetadata } from "@/config/site";
import type { Metadata } from "next";

export const metadata: Metadata = legalPageMetadata(
  "Conditions générales de vente",
  "/terms/cgv",
  "Conditions générales de vente des réservations et paiements effectués sur korí.",
  false,
);

export default function LegacyTermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
