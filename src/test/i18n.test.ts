import { describe, expect, it } from "vitest";
import { checkI18n } from "../../scripts/check-i18n.mjs";
import { NAMESPACES } from "@/i18n/messages";
import { localeFromPathname, stripLocale } from "@/i18n/config";

describe("i18n", () => {
  it("toutes les langues ont les mêmes clés que le français", () => {
    expect(checkI18n().problems).toEqual([]);
  });

  it("chaque namespace déclaré a son fichier", () => {
    expect([...checkI18n().files].sort()).toEqual(NAMESPACES.map((n) => `${n}.json`).sort());
  });

  it("lit et retire le préfixe de langue", () => {
    expect(localeFromPathname("/en/salon/1")).toBe("en");
    expect(localeFromPathname("/fresh")).toBe("fr");
    expect(stripLocale("/en/salon/1")).toBe("/salon/1");
    expect(stripLocale("/fr")).toBe("/");
    expect(stripLocale("/fresh")).toBe("/fresh");
  });
});
