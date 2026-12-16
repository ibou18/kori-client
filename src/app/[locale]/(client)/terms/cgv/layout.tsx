import { legalPageMetadata } from "@/config/site";

export const metadata = legalPageMetadata(
  "Conditions générales de vente",
  "/terms/cgv",
  "Conditions générales de vente des réservations et paiements effectués sur korí.",
);

export default function CgvLayout({ children }: { children: React.ReactNode }) {
  return children;
}
