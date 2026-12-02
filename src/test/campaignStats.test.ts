/**
 * Unit tests — aides d'affichage de la page admin « Campagnes ».
 */
import { describe, expect, it } from "vitest";
import {
  campaignKey,
  campaignLabel,
  percent,
  periodRange,
} from "../utils/campaignStats";

describe("periodRange", () => {
  const now = new Date(2026, 11, 2, 15, 30); // 2 déc. 2026, 15 h 30, heure locale

  it("« depuis le début » n'envoie pas de borne", () => {
    expect(periodRange("all", now)).toEqual({});
  });

  it("7 jours = aujourd'hui inclus, à partir de minuit il y a 6 jours", () => {
    expect(new Date(periodRange("7", now).from!).getTime()).toBe(
      new Date(2026, 10, 26, 0, 0).getTime(),
    );
  });

  it("30 jours", () => {
    expect(new Date(periodRange("30", now).from!).getTime()).toBe(
      new Date(2026, 10, 3, 0, 0).getTime(),
    );
  });
});

describe("campaignLabel", () => {
  it("affiche le nom de la campagne", () => {
    expect(
      campaignLabel({ utmSource: "meta", utmCampaign: "2026-12_pros-montreal" }),
    ).toBe("2026-12_pros-montreal");
  });

  it("signale une campagne sans nom, avec sa source si connue", () => {
    expect(campaignLabel({ utmSource: "meta", utmCampaign: null })).toBe(
      "Sans nom de campagne (meta)",
    );
    expect(campaignLabel({ utmSource: null, utmCampaign: null })).toBe(
      "Sans nom de campagne",
    );
  });
});

describe("campaignKey", () => {
  it("distingue source, support et campagne", () => {
    const a = campaignKey({ utmSource: "meta", utmMedium: "paid_social", utmCampaign: "x" });
    const b = campaignKey({ utmSource: "meta", utmMedium: "cpc", utmCampaign: "x" });
    const c = campaignKey({ utmSource: "tiktok", utmMedium: "paid_social", utmCampaign: "x" });
    expect(new Set([a, b, c]).size).toBe(3);
  });

  it("ne confond pas null et une chaîne « null »", () => {
    expect(campaignKey({ utmSource: null, utmCampaign: null })).not.toBe(
      campaignKey({ utmSource: "null", utmCampaign: "null" }),
    );
  });
});

describe("percent", () => {
  it("arrondit à l'unité", () => {
    expect(percent(1, 3)).toBe("33 %");
    expect(percent(2, 3)).toBe("67 %");
  });

  it("total nul → tiret", () => {
    expect(percent(0, 0)).toBe("—");
  });
});
