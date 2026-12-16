import { legalPageMetadata } from "@/config/site";

export const metadata = legalPageMetadata(
  "Conditions d'utilisation — clients",
  "/terms/cgu-client",
  "Conditions d'utilisation de korí pour les clients qui réservent un salon de beauté.",
);

export default function CguClientLayout({ children }: { children: React.ReactNode }) {
  return children;
}
