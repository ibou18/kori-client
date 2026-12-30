/**
 * Le deep link `kori://` ne part que pour un vrai téléphone.
 * Le robot Google mobile s'annonce comme Android : sans ce filtre, il est
 * envoyé vers un schéma d'application et n'indexe pas la page.
 */
const CRAWLER_UA =
  /bot|crawl|spider|slurp|lighthouse|headless|facebookexternalhit|embedly|pinterest|slackbot|whatsapp|discord|telegram/i;

/**
 * Navigateur intégré de TikTok (musical_ly / trill selon la région, aweme en Chine).
 * Sur iPhone, l'ouverture de `kori://` y interrompt les requêtes en cours de la page,
 * qui affiche alors « Salon non trouvé » : on reste sur la page web.
 */
const TIKTOK_UA = /musical_ly|BytedanceWebview|tiktok|trill|aweme/i;

const MOBILE_UA = /iPad|iPhone|iPod|Android/i;

export function shouldAttemptAppDeepLink(
  userAgent: string | null | undefined,
): boolean {
  if (!userAgent) return false;
  if (CRAWLER_UA.test(userAgent)) return false;
  if (TIKTOK_UA.test(userAgent)) return false;
  return MOBILE_UA.test(userAgent);
}
