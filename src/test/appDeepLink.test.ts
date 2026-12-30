import { describe, expect, it } from "vitest";
import { shouldAttemptAppDeepLink } from "@/utils/appDeepLink";

const GOOGLEBOT_MOBILE =
  "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.7390.122 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

describe("shouldAttemptAppDeepLink", () => {
  it("ouvre l'app pour un iPhone", () => {
    expect(
      shouldAttemptAppDeepLink(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(true);
  });

  it("ouvre l'app pour un Android grand public", () => {
    expect(
      shouldAttemptAppDeepLink(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe(true);
  });

  it("laisse Googlebot mobile sur la page web", () => {
    expect(shouldAttemptAppDeepLink(GOOGLEBOT_MOBILE)).toBe(false);
  });

  it.each([
    "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 musical_ly_48.2.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 musical_ly_48.3.0 BytedanceWebview/d8a21c6",
  ])("laisse le navigateur intégré de TikTok sur la page web", (userAgent) => {
    expect(shouldAttemptAppDeepLink(userAgent)).toBe(false);
  });

  it("laisse un navigateur de bureau sur la page web", () => {
    expect(
      shouldAttemptAppDeepLink(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe(false);
  });

  it("ne tente rien sans user-agent", () => {
    expect(shouldAttemptAppDeepLink("")).toBe(false);
    expect(shouldAttemptAppDeepLink(null)).toBe(false);
  });
});
