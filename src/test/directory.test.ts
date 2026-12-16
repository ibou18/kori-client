import { describe, expect, it } from "vitest";
import { citySlug, tradeIdFromSlug, tradePath } from "@/lib/directory";

describe("annuaire", () => {
  it("réunit les graphies d'une ville", () => {
    expect(citySlug("Montréal")).toBe("montreal");
    expect(citySlug("Montreal")).toBe("montreal");
    expect(citySlug("Ville de Québec")).toBe("quebec");
    expect(citySlug("Saint-Jean-sur-Richelieu")).toBe("saint-jean-sur-richelieu");
  });

  it("traduit le slug du métier selon la langue", () => {
    expect(tradeIdFromSlug("tresses")).toBe("braids");
    expect(tradeIdFromSlug("braids")).toBe("braids");
    expect(tradeIdFromSlug("manucure")).toBe("nails");
    expect(tradeIdFromSlug("inconnu")).toBeNull();
    expect(tradePath("en", "montreal", "braids")).toBe("/en/montreal/braids");
    expect(tradePath("fr", "montreal", "braids")).toBe("/fr/montreal/tresses");
  });
});
