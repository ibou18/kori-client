/**
 * Unit tests — provenance marketing (UTM, identifiants de clic).
 */
import { describe, expect, it } from "vitest";
import {
  ATTRIBUTION_TTL_MS,
  mergeAttribution,
  parseAttribution,
  type Attribution,
} from "../utils/attribution";

const NOW = new Date("2026-12-02T12:00:00Z");
const SITE = "https://www.koribeauty.com";

describe("parseAttribution", () => {
  it("lit les UTM et l'identifiant de clic Meta", () => {
    const a = parseAttribution(
      `${SITE}/fr/inscription?utm_source=meta&utm_medium=paid_social&utm_campaign=2026-12_pros-montreal&utm_content=video-a&fbclid=AbC`,
      "https://l.facebook.com/",
      NOW,
    );
    expect(a).toEqual({
      utmSource: "meta",
      utmMedium: "paid_social",
      utmCampaign: "2026-12_pros-montreal",
      utmContent: "video-a",
      fbclid: "AbC",
      landingPath:
        "/fr/inscription?utm_source=meta&utm_medium=paid_social&utm_campaign=2026-12_pros-montreal&utm_content=video-a&fbclid=AbC",
      referrer: "https://l.facebook.com/",
      firstSeenAt: NOW.toISOString(),
    });
  });

  it("décode les valeurs encodées par Meta ({{campaign.name}} avec espaces)", () => {
    const a = parseAttribution(`${SITE}/fr/inscription?utm_campaign=Pros%20Montr%C3%A9al`, "", NOW);
    expect(a?.utmCampaign).toBe("Pros Montréal");
  });

  it("un identifiant de clic seul suffit (TikTok, Google)", () => {
    expect(parseAttribution(`${SITE}/?ttclid=T1`, "", NOW)?.ttclid).toBe("T1");
    expect(parseAttribution(`${SITE}/?gclid=G1`, "", NOW)?.gclid).toBe("G1");
  });

  it("ignore une visite sans UTM ni clic", () => {
    expect(parseAttribution(`${SITE}/fr/inscription?step=2`, "https://google.com/", NOW)).toBeNull();
  });

  it("ignore les paramètres vides", () => {
    expect(parseAttribution(`${SITE}/?utm_source=&utm_campaign=%20`, "", NOW)).toBeNull();
  });

  it("ne garde pas un referrer interne au site", () => {
    const a = parseAttribution(`${SITE}/fr/inscription?utm_source=meta`, `${SITE}/fr`, NOW);
    expect(a?.referrer).toBeUndefined();
  });

  it("URL illisible → null", () => {
    expect(parseAttribution("pas une url", "", NOW)).toBeNull();
  });
});

describe("mergeAttribution", () => {
  const at = (msAgo: number, campaign: string): Attribution => ({
    utmCampaign: campaign,
    firstSeenAt: new Date(NOW.getTime() - msAgo).toISOString(),
  });

  it("une nouvelle arrivée avec UTM remplace l'ancienne (dernier clic)", () => {
    expect(mergeAttribution(at(1000, "ancienne"), at(0, "nouvelle"), NOW)?.utmCampaign).toBe("nouvelle");
  });

  it("une visite sans UTM garde la provenance stockée", () => {
    expect(mergeAttribution(at(1000, "ancienne"), null, NOW)?.utmCampaign).toBe("ancienne");
  });

  it("une provenance de plus de 30 jours expire", () => {
    expect(mergeAttribution(at(ATTRIBUTION_TTL_MS + 1, "vieille"), null, NOW)).toBeNull();
    expect(mergeAttribution(at(ATTRIBUTION_TTL_MS - 1, "limite"), null, NOW)?.utmCampaign).toBe("limite");
  });

  it("date stockée illisible → expirée", () => {
    expect(mergeAttribution({ firstSeenAt: "n'importe quoi" }, null, NOW)).toBeNull();
  });
});
