"use client";

import { type LegalSection, LegalPage } from "@/app/components/legal/LegalPage";
import { useTranslations } from "next-intl";

const SUPPORT_EMAIL = "support@koribeauty.com";

/** Ordre des sections (clés de `home.privacy.sections`) et nombre de puces de chacune. */
const SECTIONS = [
  { id: "collecte", items: 0 },
  { id: "utilisation", items: 5 },
  { id: "protection", items: 0 },
  { id: "partage", items: 3 },
  { id: "cookies", items: 0 },
  { id: "droits", items: 5 },
  { id: "conservation", items: 0 },
  { id: "modifications", items: 0 },
] as const;
type ItemsSectionId = "utilisation" | "partage" | "droits";
type ItemKey = `sections.${ItemsSectionId}.items.${"1" | "2" | "3"}`;

/** Politique de confidentialité korí (textes : `home.privacy`). */
export default function PrivacyPolicy() {
  const t = useTranslations("home.privacy");
  const tLegal = useTranslations("home.support.legal");

  return (
    <LegalPage
      title={t("title")}
      updated={t("updated")}
      intro={t("intro")}
      tocTitle={t("tocTitle")}
      sections={SECTIONS.map(
        ({ id, items }): LegalSection => ({
          id,
          title: t(`sections.${id}.title`),
          paragraphs: [t(`sections.${id}.text`)],
          items: items
            ? Array.from({ length: items }, (_, i) =>
                // Clé construite : `sections.<id>.items.<n>`, vérifiée par i18n:check
                t(`sections.${id}.items.${i + 1}` as ItemKey),
              )
            : undefined,
        }),
      )}
      contact={{
        title: t("contact.title"),
        description: t("contact.description"),
        cta: t("contact.cta"),
        email: SUPPORT_EMAIL,
      }}
      acceptance={t("acceptance")}
      related={{
        title: t("related"),
        links: [
          { label: tLegal("clientTerms"), href: "/terms/cgu-client" },
          { label: tLegal("proTerms"), href: "/terms/cgu-pro" },
          { label: tLegal("cancellation"), href: "/terms/cancellation-policy" },
        ],
      }}
    />
  );
}
