import { describe, expect, it } from "vitest";

import { isTemporaryPhone, missingBookingProfileFields } from "./bookingProfile";

describe("isTemporaryPhone", () => {
  it("reconnaît le numéro provisoire du serveur (999 + 10 chiffres)", () => {
    expect(isTemporaryPhone("9991234567801")).toBe(true);
  });
  it("ne prend pas un vrai numéro pour un provisoire", () => {
    expect(isTemporaryPhone("+15145550123")).toBe(false);
    expect(isTemporaryPhone("999123")).toBe(false);
    expect(isTemporaryPhone(undefined)).toBe(false);
  });
});

describe("missingBookingProfileFields", () => {
  it("profil complet : rien à demander", () => {
    expect(missingBookingProfileFields({ firstName: "Ibrahima", lastName: "Diallo", phone: "+15145550123" })).toEqual([]);
  });
  it("compte Google sans nom de famille et téléphone provisoire", () => {
    expect(missingBookingProfileFields({ firstName: "Walys", lastName: "", phone: "9991234567801" })).toEqual([
      "lastName",
      "phone",
    ]);
  });
  it("nom d'un seul caractère refusé, comme côté serveur", () => {
    expect(missingBookingProfileFields({ firstName: "A", lastName: "B", phone: "+15145550123" })).toEqual([
      "firstName",
      "lastName",
    ]);
  });
  it("utilisateur absent : tout est demandé", () => {
    expect(missingBookingProfileFields(undefined)).toEqual(["firstName", "lastName", "phone"]);
  });
});
