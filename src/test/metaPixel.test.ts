/**
 * Unit tests — événements du pixel Meta.
 * Meta interdit les données personnelles dans les paramètres d'événement :
 * email et téléphone doivent passer par la correspondance avancée (`init`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  trackMetaConversion,
  trackMetaCustomEvent,
  trackMetaEvent,
} from "../components/MetaPixel";

describe("pixel Meta", () => {
  const fbq = vi.fn();

  beforeEach(() => {
    fbq.mockReset();
    vi.stubGlobal("window", { fbq });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("CompleteRegistration : email et téléphone en correspondance avancée, pas dans l'événement", () => {
    trackMetaConversion(" Owner@Salon.COM ", "+1(514) 555-1234");

    const inits = fbq.mock.calls.filter((c) => c[0] === "init");
    expect(inits.map((c) => c[1])).toEqual(["2063602337538405"]);
    for (const call of inits) {
      expect(call[2]).toEqual({ em: "owner@salon.com", ph: "15145551234" });
    }

    const track = fbq.mock.calls.find((c) => c[0] === "track");
    expect(track).toEqual(["track", "CompleteRegistration", { content_type: "prestataire_beaute" }]);
    expect(JSON.stringify(track)).not.toMatch(/salon\.com|5551234/);
  });

  it("sans email ni téléphone : pas de ré-initialisation", () => {
    trackMetaConversion();
    expect(fbq.mock.calls).toEqual([
      ["track", "CompleteRegistration", { content_type: "prestataire_beaute" }],
    ]);
  });

  it("pixel absent (bloqueur de pub) : aucune erreur", () => {
    vi.stubGlobal("window", {});
    expect(() => trackMetaConversion("a@b.c", "1")).not.toThrow();
    expect(() => trackMetaEvent("Lead")).not.toThrow();
  });

  it("événement Lead", () => {
    trackMetaEvent("Lead", { content_type: "prestataire_beaute" });
    expect(fbq).toHaveBeenCalledWith("track", "Lead", { content_type: "prestataire_beaute" });
  });

  it("événement personnalisé (entonnoir d'inscription) : trackCustom", () => {
    trackMetaCustomEvent("RegistrationStepCompleted", { step: 1 });
    expect(fbq).toHaveBeenCalledWith("trackCustom", "RegistrationStepCompleted", {
      step: 1,
    });
    vi.stubGlobal("window", {});
    expect(() => trackMetaCustomEvent("RegistrationStepCompleted")).not.toThrow();
  });
});
