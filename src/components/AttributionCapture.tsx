"use client";

import { captureAttribution } from "@/utils/attribution";
import { useEffect } from "react";

/**
 * Garde les UTM / identifiants de clic de l'URL d'arrivée, quelle que soit la
 * page : la personne peut arriver sur l'accueil et s'inscrire plus tard.
 */
export function AttributionCapture() {
  useEffect(() => {
    captureAttribution();
  }, []);
  return null;
}
