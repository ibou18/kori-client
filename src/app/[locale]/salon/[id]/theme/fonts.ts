/**
 * Polices du mini-site, auto-hébergées dans le dépôt (`./fonts/*.woff2`) et chargées
 * par `next/font/local` : zéro requête vers Google, ni côté visiteur ni au build.
 * Elles passaient par `next/font/google`, dont le téléchargement au build échouait
 * par intermittence sur Vercel (« Cannot read properties of null (reading '1') »).
 *
 * Fichiers : paquets @fontsource (licence OFL, voir ./fonts/licenses), sous-ensembles
 * latin et latin-ext fusionnés en un fichier par graisse avec fontTools. Pour ajouter
 * une graisse, refaire la même fusion plutôt que pointer deux fichiers sur une graisse.
 *
 * La liste est fermée : `next/font` exige des appels déclaratifs au niveau module.
 * Trois paires sont proposées dans l'éditeur (KAN-16) : Bricolage Grotesque +
 * Inter (maquette), Playfair Display + Inter, DM Sans seule. Les six autres
 * familles restent chargées pour les sites qui les avaient choisies (P1).
 */
import localFont from "next/font/local";
import type { SalonSiteFontKey } from "./salonTheme";

const bricolage = localFont({
  src: [
    { path: "./fonts/bricolage-grotesque-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/bricolage-grotesque-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const inter = localFont({
  src: [
    { path: "./fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/inter-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/inter-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/inter-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const fraunces = localFont({
  src: [
    { path: "./fonts/fraunces-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/fraunces-600.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
const playfair = localFont({
  src: [
    { path: "./fonts/playfair-display-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/playfair-display-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/cormorant-garamond-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
const manrope = localFont({
  src: [
    { path: "./fonts/manrope-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/manrope-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/manrope-800.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const dmSans = localFont({
  src: [
    { path: "./fonts/dm-sans-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/dm-sans-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/dm-sans-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const spaceGrotesk = localFont({
  src: [
    { path: "./fonts/space-grotesk-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/space-grotesk-600.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const poppins = localFont({
  src: [
    { path: "./fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
const bebas = localFont({
  src: [
    { path: "./fonts/bebas-neue-400.woff2", weight: "400", style: "normal" },
  ],
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/** Famille CSS réelle des titres (nom généré par next/font) pour chaque clé. */
export const SALON_FONT_FAMILIES: Record<SalonSiteFontKey, string> = {
  BRICOLAGE: bricolage.style.fontFamily,
  PLAYFAIR: playfair.style.fontFamily,
  DM_SANS: dmSans.style.fontFamily,
  FRAUNCES: fraunces.style.fontFamily,
  CORMORANT: cormorant.style.fontFamily,
  MANROPE: manrope.style.fontFamily,
  SPACE_GROTESK: spaceGrotesk.style.fontFamily,
  POPPINS: poppins.style.fontFamily,
  BEBAS: bebas.style.fontFamily,
};

/** Famille CSS réelle du corps de texte pour chaque clé (Inter pour les paires de la maquette, DM Sans sinon). */
export const SALON_BODY_FONT_FAMILIES: Record<SalonSiteFontKey, string> = {
  BRICOLAGE: inter.style.fontFamily,
  PLAYFAIR: inter.style.fontFamily,
  DM_SANS: dmSans.style.fontFamily,
  FRAUNCES: dmSans.style.fontFamily,
  CORMORANT: dmSans.style.fontFamily,
  MANROPE: dmSans.style.fontFamily,
  SPACE_GROTESK: dmSans.style.fontFamily,
  POPPINS: dmSans.style.fontFamily,
  BEBAS: dmSans.style.fontFamily,
};
