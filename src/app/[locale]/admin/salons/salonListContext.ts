/**
 * Contexte de la liste admin des salons, mémorisé à l'ouverture d'une fiche :
 * filtres et page en cours, pour passer au salon précédent / suivant depuis la
 * fiche et revenir à la même page de la liste.
 */

export interface SalonListParams {
  limit: number;
  offset: number;
  isActive?: boolean;
  isVerified?: boolean;
  city?: string;
  search?: string;
  visibleInApp?: boolean;
}

export interface SalonListContext {
  params: SalonListParams;
  /** Identifiants de la page `params`, dans l'ordre affiché. */
  ids: string[];
  total: number;
  /** Query string de la liste (filtres, page), pour le bouton Retour. */
  listQuery: string;
}

const KEY = "kori.admin.salons.listContext";

export function saveSalonListContext(ctx: SalonListContext): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(ctx));
  } catch {
    // Stockage indisponible (navigation privée stricte) : pas de navigation.
  }
}

export function readSalonListContext(): SalonListContext | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const ctx = JSON.parse(raw) as SalonListContext;
    return Array.isArray(ctx?.ids) && ctx.params ? ctx : null;
  } catch {
    return null;
  }
}
