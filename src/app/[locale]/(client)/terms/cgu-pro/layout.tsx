import { legalPageMetadata } from "@/config/site";

export const metadata = legalPageMetadata(
  "Conditions de service des professionnels",
  "/terms/cgu-pro",
  "Conditions de service des professionnels qui utilisent korí pour recevoir des réservations.",
);

export default function CguProLayout({ children }: { children: React.ReactNode }) {
  return children;
}
