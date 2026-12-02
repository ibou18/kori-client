/**
 * Unit tests — événements du pixel TikTok.
 * Email et téléphone passent par `ttq.identify`, jamais dans l'événement.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackTikTokConversion, trackTikTokEvent } from "../components/TikTokPixel";

describe("pixel TikTok", () => {
  const ttq = { page: vi.fn(), track: vi.fn(), identify: vi.fn() };

  beforeEach(() => {
    Object.values(ttq).forEach((fn) => fn.mockReset());
    vi.stubGlobal("window", { ttq });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("CompleteRegistration : identify normalisé, aucune donnée personnelle dans l'événement", () => {
    trackTikTokConversion(" Owner@Salon.COM ", "+1(514) 555-1234");

    expect(ttq.identify).toHaveBeenCalledWith({
      email: "owner@salon.com",
      phone_number: "+15145551234",
    });
    expect(ttq.track).toHaveBeenCalledWith("CompleteRegistration", {
      content_type: "prestataire_beaute",
    });
    expect(JSON.stringify(ttq.track.mock.calls)).not.toMatch(/salon\.com|5551234/);
  });

  it("sans email ni téléphone : pas d'identify", () => {
    trackTikTokConversion();
    expect(ttq.identify).not.toHaveBeenCalled();
    expect(ttq.track).toHaveBeenCalledTimes(1);
  });

  it("pixel absent (bloqueur de pub) : aucune erreur", () => {
    vi.stubGlobal("window", {});
    expect(() => trackTikTokConversion("a@b.c", "1")).not.toThrow();
    expect(() => trackTikTokEvent("Lead")).not.toThrow();
  });

  it("événement Lead", () => {
    trackTikTokEvent("Lead", { content_type: "prestataire_beaute" });
    expect(ttq.track).toHaveBeenCalledWith("Lead", { content_type: "prestataire_beaute" });
  });
});
