/**
 * Unit tests — brouillon du formulaire d'inscription (persistance locale).
 */
import { describe, expect, it } from "vitest";
import {
  REGISTER_DRAFT_TTL_MS,
  REGISTER_DRAFT_VERSION,
  isDraftEmpty,
  parseDraft,
  pickDraftFields,
  serializeDraft,
  type RegisterDraftFields,
} from "../utils/registerDraft";

const NOW = new Date("2026-12-03T12:00:00Z");

const fields = (): RegisterDraftFields => ({
  email: "owner@salon.com",
  lastName: "Dupont",
  firstName: "Alice",
  phone: "5145551234",
  countryCode: "+1",
  selectedCountryCode: "CA",
  acceptTerms: true,
  services: ["HAIRDRESSER"],
  extraOffer: "no",
  collectDeposit: "no",
  salonName: "Studio Kori",
  salonDescription: "",
  salonAddress: null,
});

describe("pickDraftFields", () => {
  it("exclut le mot de passe et les photos", () => {
    const picked = pickDraftFields({
      ...fields(),
      password: "secret1",
      confirmPassword: "secret1",
      salonImages: [{ name: "a.jpg" }],
      salonHours: [],
    } as RegisterDraftFields & Record<string, unknown>);
    expect(picked).toEqual(fields());
    expect(JSON.stringify(picked)).not.toMatch(/secret1|a\.jpg/);
  });
});

describe("serializeDraft / parseDraft", () => {
  it("rend les champs et l'étape", () => {
    const raw = serializeDraft(fields(), 1, NOW);
    const draft = parseDraft(raw, NOW);
    expect(draft).toEqual({
      version: REGISTER_DRAFT_VERSION,
      savedAt: NOW.toISOString(),
      step: 1,
      fields: fields(),
    });
  });

  it("expire après 7 jours", () => {
    const raw = serializeDraft(fields(), 1, NOW);
    const later = new Date(NOW.getTime() + REGISTER_DRAFT_TTL_MS + 1);
    expect(parseDraft(raw, later)).toBeNull();
    const justBefore = new Date(NOW.getTime() + REGISTER_DRAFT_TTL_MS - 1);
    expect(parseDraft(raw, justBefore)).not.toBeNull();
  });

  it("ignore une autre version, un JSON illisible ou une forme inattendue", () => {
    expect(parseDraft(null, NOW)).toBeNull();
    expect(parseDraft("{", NOW)).toBeNull();
    expect(parseDraft(JSON.stringify({ version: 99 }), NOW)).toBeNull();
    expect(
      parseDraft(
        JSON.stringify({
          version: REGISTER_DRAFT_VERSION,
          savedAt: NOW.toISOString(),
          step: 0,
          fields: { email: 42 },
        }),
        NOW,
      ),
    ).toBeNull();
  });

  it("une étape invalide retombe sur 0", () => {
    const raw = JSON.stringify({
      version: REGISTER_DRAFT_VERSION,
      savedAt: NOW.toISOString(),
      step: -3,
      fields: fields(),
    });
    expect(parseDraft(raw, NOW)?.step).toBe(0);
  });
});

describe("isDraftEmpty", () => {
  it("vide quand rien n'est saisi", () => {
    expect(
      isDraftEmpty({
        ...fields(),
        email: "",
        firstName: "",
        lastName: "",
        phone: "",
        salonName: "",
        services: [],
        salonAddress: null,
      }),
    ).toBe(true);
  });
  it("non vide dès qu'un champ est rempli", () => {
    expect(isDraftEmpty(fields())).toBe(false);
  });
});
