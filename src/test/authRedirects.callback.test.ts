import { describe, expect, it } from "vitest";

import { safeCallbackPath } from "@/utils/authRedirects";

const origin = "https://koribeauty.com";

describe("safeCallbackPath", () => {
  it("garde un chemin relatif du site", () => {
    expect(safeCallbackPath("/en/salon/abc", origin)).toBe("/en/salon/abc");
  });
  it("accepte l'URL absolue du même site posée par le middleware", () => {
    expect(safeCallbackPath("https://koribeauty.com/fr/admin/calendrier?d=1", origin)).toBe("/fr/admin/calendrier?d=1");
  });
  it("refuse un autre domaine", () => {
    expect(safeCallbackPath("https://evil.com/fr", origin)).toBeNull();
    expect(safeCallbackPath("//evil.com/fr", origin)).toBeNull();
    expect(safeCallbackPath("javascript:alert(1)", origin)).toBeNull();
  });
  it("ne renvoie pas vers la page de connexion", () => {
    expect(safeCallbackPath("/fr/auth/signin", origin)).toBeNull();
  });
  it("absent : null", () => {
    expect(safeCallbackPath(null, origin)).toBeNull();
  });
});
