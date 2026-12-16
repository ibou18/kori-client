import { legalPageMetadata } from "@/config/site";

export const metadata = legalPageMetadata(
  "Politique de confidentialité",
  "/terms/privacy-policy",
  "Politique de confidentialité de korí : données collectées, utilisation et droits des utilisateurs.",
);

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
