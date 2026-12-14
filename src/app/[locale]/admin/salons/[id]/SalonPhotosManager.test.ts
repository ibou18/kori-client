import { describe, expect, it } from "vitest";
import fr from "../../../../../../messages/fr/proSalon.json";
import { checkSalonPhotoFile } from "./SalonPhotosManager";

describe("checkSalonPhotoFile", () => {
  it("accepte PNG, JPG et WebP jusqu'à 10 Mo", () => {
    expect(checkSalonPhotoFile({ type: "image/jpeg", size: 10 * 1024 * 1024 })).toBeNull();
    expect(checkSalonPhotoFile({ type: "image/png", size: 1 })).toBeNull();
    expect(checkSalonPhotoFile({ type: "image/webp", size: 1 })).toBeNull();
  });
  it("refuse les autres formats et les fichiers trop lourds", () => {
    const format = checkSalonPhotoFile({ type: "image/heic", size: 1 });
    const size = checkSalonPhotoFile({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 });
    expect(format).toBe("unsupportedFormat");
    expect(size).toBe("tooLarge");
    // Les clés renvoyées pointent vers les bons messages.
    expect(fr.photos.errors[format!]).toMatch(/Format/);
    expect(fr.photos.errors[size!]).toMatch(/10 Mo/);
  });
});
