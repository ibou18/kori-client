import { legalPageMetadata } from "@/config/site";

export const metadata = legalPageMetadata(
  "Politique d'annulation",
  "/terms/cancellation-policy",
  "Politique d'annulation des rendez-vous réservés sur korí.",
);

export default function CancellationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
