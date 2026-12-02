/**
 * Aides d'affichage de la page admin « Campagnes »
 * (provenance marketing des inscriptions, kori-server/docs/MARKETING_ATTRIBUTION.md).
 */
import dayjs from "dayjs";

export type CampaignPeriod = "7" | "30" | "90" | "all";

interface CampaignLike {
  utmSource: string | null;
  utmMedium?: string | null;
  utmCampaign: string | null;
}

/**
 * Bornes envoyées au serveur. Une période de N jours inclut aujourd'hui et part
 * de minuit, N - 1 jours plus tôt (heure locale du navigateur).
 */
export function periodRange(
  period: CampaignPeriod,
  now: Date = new Date(),
): { from?: string } {
  if (period === "all") return {};
  const days = Number(period);
  return {
    from: dayjs(now)
      .subtract(days - 1, "day")
      .startOf("day")
      .toISOString(),
  };
}

/** Identifiant stable d'une campagne : même regroupement que le serveur. */
export function campaignKey(campaign: CampaignLike): string {
  return JSON.stringify([
    campaign.utmSource,
    campaign.utmMedium ?? null,
    campaign.utmCampaign,
  ]);
}

/**
 * Nom affiché. Sans `utm_campaign` (clic publicitaire sans UTM, ou lien mal
 * paramétré), on le dit plutôt que d'afficher une ligne vide.
 */
export function campaignLabel(campaign: CampaignLike): string {
  if (campaign.utmCampaign) return campaign.utmCampaign;
  return campaign.utmSource
    ? `Sans nom de campagne (${campaign.utmSource})`
    : "Sans nom de campagne";
}

/** « 33 % », arrondi à l'unité ; « — » quand le total est nul. */
export function percent(part: number, total: number): string {
  if (total <= 0) return "—";
  return `${Math.round((part / total) * 100)} %`;
}
