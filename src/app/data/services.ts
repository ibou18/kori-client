/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Attribution } from "@/utils/attribution";
import { handleError, requestWrapper } from "../../config/requestsConfig";

// ============================================================================
// AUTHENTICATION
// ============================================================================

export const loginApi = async (data: { email: string; password: string }) => {
  try {
    const response = await requestWrapper.post("/auth/login", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la connexion");
    return null;
  }
};

export const registerApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/auth/register", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'inscription");
    return null;
  }
};

export const registerSalonApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/auth/register-salon", data);
    return response.data;
  } catch (error) {
    // handleError lance toujours une erreur, donc on ne retourne jamais null
    handleError(error, "Erreur lors de l'inscription du salon");
  }
};

export const uploadSalonImagesApi = async (data: {
  salonId: string;
  images: {
    base64: string;
    fileName: string;
    mimeType: string;
    alt?: string;
    caption?: string;
    order: number;
    isMain: boolean;
  }[];
}) => {
  try {
    const response = await requestWrapper.post("/auth/upload-salon-images", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'upload des images");
    return null;
  }
};

// ============================================================================
// PROSPECTS (Inscription rapide)
// ============================================================================

export const createProspectApi = async (data: {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  indicatif?: string;
  /** Optionnel pour `inscription_web` (étape 1 de /inscription : pas encore choisis). */
  services?: string[];
  /** `landing_page` (formulaire rapide) ou `inscription_web` (étape 1 de /inscription). */
  source?: string;
  /** Provenance marketing (UTM), voir utils/attribution.ts. */
  acquisition?: Attribution;
  /** Langue du site (fr / en) : langue des relances envoyées au prospect. */
  language?: string;
}) => {
  try {
    const response = await requestWrapper.post("/prospects", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'inscription");
    return null;
  }
};

export const getProspectsApi = async (params?: {
  status?: string;
  source?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  try {
    const response = await requestWrapper.get("/prospects", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des prospects");
    return null;
  }
};

export const getProspectByIdApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/prospects/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du prospect");
    return null;
  }
};

export type AdminShortLinkTargetType = "salon" | "service" | "other";

export interface AdminShortLinkRow {
  id: string;
  code: string;
  longUrl: string;
  shortUrl: string;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
  targetType: AdminShortLinkTargetType;
  salonId: string | null;
  salonName: string | null;
}

export const getAdminShortLinksApi = async (params?: {
  limit?: number;
  offset?: number;
  type?: "all" | "salon" | "service" | "other";
  search?: string;
}) => {
  try {
    const response = await requestWrapper.get("/short-links/admin", {
      params: {
        limit: params?.limit,
        offset: params?.offset,
        type: params?.type === "all" ? undefined : params?.type,
        search: params?.search?.trim() || undefined,
      },
    });
    return response.data as {
      success?: boolean;
      data?: AdminShortLinkRow[];
      pagination?: {
        total: number;
        limit: number;
        offset: number;
        hasMore?: boolean;
      };
    };
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des liens courts");
    return null;
  }
};

// --- Provenance marketing des inscriptions (admin) ---------------------------
// Voir kori-server/docs/MARKETING_ATTRIBUTION.md

/** Valeur de filtre « champ non renseigné » côté serveur. */
export const ACQUISITION_NONE = "__none__";

export interface AcquisitionPeriodParams {
  /** ISO 8601, inclus. */
  from?: string;
  /** ISO 8601, exclus. */
  to?: string;
}

export interface AcquisitionAdSummary {
  utmContent: string | null;
  prospects: number;
  signups: number;
  chargesEnabled: number;
}

export interface AcquisitionCampaignSummary {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  /** Étape 1 de /inscription franchie (prospect), salon créé ou non. Compté depuis déc. 2026. */
  prospects: number;
  signups: number;
  chargesEnabled: number;
  firstAt: string;
  lastAt: string;
  ads: AcquisitionAdSummary[];
}

export interface AcquisitionSummary {
  totals: {
    salons: number;
    attributed: number;
    unattributed: number;
    /** Étapes 1 de /inscription franchies sur la période, toutes campagnes. */
    prospects: number;
  };
  campaigns: AcquisitionCampaignSummary[];
}

export interface AcquisitionSalonRow {
  id: string;
  salonId: string;
  salonName: string;
  salonEmail: string;
  salonPhone: string;
  salonCity: string | null;
  chargesEnabled: boolean;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  landingPath: string | null;
  createdAt: string;
}

export const getAdminAcquisitionSummaryApi = async (
  params: AcquisitionPeriodParams,
) => {
  try {
    const response = await requestWrapper.get("/acquisitions/admin/summary", {
      params: { from: params.from, to: params.to },
    });
    return response.data as { success?: boolean; data?: AcquisitionSummary };
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des campagnes");
    return null;
  }
};

export const getAdminAcquisitionSalonsApi = async (
  params: AcquisitionPeriodParams & {
    /** `null` = sans valeur (envoyé comme ACQUISITION_NONE). */
    source?: string | null;
    campaign?: string | null;
    limit?: number;
    offset?: number;
  },
) => {
  const filter = (value: string | null | undefined) =>
    value === undefined ? undefined : (value ?? ACQUISITION_NONE);
  try {
    const response = await requestWrapper.get("/acquisitions/admin/salons", {
      params: {
        from: params.from,
        to: params.to,
        source: filter(params.source),
        campaign: filter(params.campaign),
        limit: params.limit,
        offset: params.offset,
      },
    });
    return response.data as {
      success?: boolean;
      data?: AcquisitionSalonRow[];
      pagination?: { total: number; limit: number; offset: number; hasMore?: boolean };
    };
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des salons");
    return null;
  }
};

export const updateProspectStatusApi = async (data: {
  id: string;
  status: string;
  notes?: string;
}) => {
  try {
    const response = await requestWrapper.patch(`/prospects/${data.id}/status`, {
      status: data.status,
      notes: data.notes,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour du statut");
    return null;
  }
};

/** Rapport d'import des leads Meta (kori-server docs/PROSPECTS_META.md). */
export interface MetaImportReport {
  dryRun: boolean;
  total: number;
  created: number;
  merged: number;
  duplicates: number;
  alreadyCustomers: number;
  invalid: number;
  nurtureStarted: number;
  headers: string[];
  rows: Array<{
    row: number;
    email: string | null;
    name?: string;
    campaign?: string | null;
    outcome: "created" | "merged" | "duplicate" | "converted" | "invalid";
    reason?: string;
  }>;
}

/**
 * Import d'un export CSV de leads Meta. `dryRun` : aperçu, rien n'est écrit.
 * `startNurture` : démarre les relances automatiques des nouveaux prospects.
 */
export const importMetaLeadsApi = async (params: {
  file: File;
  dryRun: boolean;
  startNurture: boolean;
}): Promise<MetaImportReport> => {
  const formData = new FormData();
  formData.append("file", params.file);
  try {
    const response = await requestWrapper.post("/prospects/import/meta", formData, {
      params: { dryRun: params.dryRun, startNurture: params.startNurture },
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data?.data;
  } catch (error) {
    return handleError(error, "Erreur lors de l'import des leads Meta");
  }
};

/** Prospects que les relances font remonter à l'équipe (« À contacter »). */
export const getProspectsToContactApi = async (params?: { limit?: number; offset?: number }) => {
  try {
    const response = await requestWrapper.get("/prospects/to-contact", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des prospects à contacter");
    return null;
  }
};

export type NurtureStep = "J0" | "J1" | "J3" | "J7";

/** Résultat de l'ajout d'un prospect à la main (POST /prospects/manual). */
export interface ManualProspectResult {
  prospect: { id: string; firstName: string; lastName?: string | null; email: string };
  outcome: "created" | "merged" | "converted";
  nurtureStarted: boolean;
  nurtureBlockedReason: "UNSUBSCRIBED" | "CONVERTED" | "ALREADY_STARTED" | "INACTIVE_STATUS" | null;
  /** Premier courriel (J0) : envoyé, échoué, ou pas d'envoi. */
  email: "sent" | "failed" | "none";
}

/**
 * Ajout d'un prospect à la main (salon visité). `sendNow` : envoie tout de suite
 * le premier courriel de relance, puis la séquence continue.
 */
export const createManualProspectApi = async (params: {
  firstName: string;
  lastName?: string;
  businessName?: string;
  email: string;
  phone?: string;
  indicatif?: string;
  city?: string;
  language?: string;
  note?: string;
  sendNow: boolean;
}): Promise<ManualProspectResult> => {
  try {
    const response = await requestWrapper.post("/prospects/manual", params);
    return response.data?.data;
  } catch (error) {
    return handleError(error, "Erreur lors de l'ajout du prospect");
  }
};

/** Envoi de test d'une étape de relance (aucune écriture dans l'historique). */
export const sendNurtureTestApi = async (params: {
  step: NurtureStep;
  to?: string;
  lang?: string;
  prospectId?: string;
  smsTo?: string;
}): Promise<{ email: { to: string; subject: string }; sms: { to: string } | null; signupUrl: string }> => {
  try {
    const response = await requestWrapper.post("/prospects/nurture/test", params);
    return response.data?.data;
  } catch (error) {
    return handleError(error, "Erreur lors de l'envoi de test");
  }
};

/** État des relances sur le serveur (PROSPECT_NURTURE_ENABLED, mode test). */
export interface NurtureStatus {
  enabled: boolean;
  testMode: boolean;
}

/** `null` si l'état est inconnu (serveur plus ancien sans la route) : l'UI reste neutre. */
export const getNurtureStatusApi = async (): Promise<NurtureStatus | null> => {
  try {
    const response = await requestWrapper.get("/prospects/nurture/status");
    return response.data?.data ?? null;
  } catch {
    return null;
  }
};

/** Données du lien d'inscription pré-rempli (`/inscription?p=<jeton>`), public. */
export interface ProspectPrefill {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  indicatif: string;
  services: string[];
  language: string | null;
}

export const getProspectPrefillApi = async (token: string): Promise<ProspectPrefill | null> => {
  try {
    const response = await requestWrapper.get(
      `/prospects/prefill/${encodeURIComponent(token)}`,
    );
    return response.data?.data ?? null;
  } catch {
    // Lien expiré ou déjà utilisé : le formulaire reste simplement vide.
    return null;
  }
};

// ============================================================================
// ACTIVATION DES SALONS (kori-server docs/PROSPECTS_META.md, « Suivi des salons »)
// ============================================================================

export type OnboardingStepKey =
  | "profile"
  | "photos"
  | "services"
  | "stripeStarted"
  | "stripeActive"
  | "miniSiteShared"
  | "depositEnabled"
  | "firstBooking"
  | "firstReview";

export type OnboardingStage = "ACTIVE" | "IN_PROGRESS" | "BLOCKED";

export interface OnboardingStepState {
  key: OnboardingStepKey;
  level: "required" | "recommended" | "goal";
  done: boolean;
  reachedAt: string | null;
  estimated: boolean;
}

export interface SalonOnboardingRow {
  salonId: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  daysSinceSignup: number;
  owner: { firstName: string | null; lastName: string | null; email: string; phone: string | null } | null;
  campaign: { utmSource: string | null; utmCampaign: string | null; utmContent: string | null } | null;
  steps: OnboardingStepState[];
  doneCount: number;
  requiredDone: number;
  requiredTotal: number;
  nextStep: OnboardingStepKey | null;
  stage: OnboardingStage;
  blockedReasons: string[];
  counts: { photos: number; services: number; customServices: number; bookings: number; reviews: number; shortLinkClicks: number };
  stripe: { disabledReason: string | null; requirementsDue: number };
  crm: { status: string | null; nextFollowUpAt: string | null };
}

export interface OnboardingSummary {
  salons: number;
  stages: Record<OnboardingStage, number>;
  stepCounts: Record<OnboardingStepKey, number>;
  stripeActiveD7: { eligible: number; reached: number };
  stripeActiveD14: { eligible: number; reached: number };
  medianDaysToFirstBooking: number | null;
}

export interface OnboardingTimelineEvent {
  type: "prospect" | "prospectMessage" | "signup" | "milestone";
  at: string;
  step?: string;
  source?: string | null;
  campaign?: string | null;
  ad?: string | null;
  channels?: string[];
  estimated?: boolean;
  stillDone?: boolean;
}

export const getAdminOnboardingApi = async (params: {
  days?: number;
  stage?: OnboardingStage;
  campaign?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{
  summary: OnboardingSummary;
  salons: SalonOnboardingRow[];
  pagination: { total: number; limit: number; offset: number };
}> => {
  try {
    const response = await requestWrapper.get("/admin/onboarding", { params });
    return response.data?.data;
  } catch (error) {
    return handleError(error, "Erreur lors du chargement de l'activation des salons");
  }
};

export const getAdminSalonOnboardingApi = async (
  salonId: string,
): Promise<{ salon: SalonOnboardingRow; timeline: OnboardingTimelineEvent[] }> => {
  try {
    const response = await requestWrapper.get(`/admin/salons/${salonId}/onboarding`);
    return response.data?.data;
  } catch (error) {
    return handleError(error, "Erreur lors du chargement de l'évolution du salon");
  }
};

// ============================================================================
// CRM (notes de suivi sur salons et clients) — admin / support
// ============================================================================

export type CrmSubjectParams = { salonId: string } | { userId: string } | { prospectId: string };

export const getCrmNotesApi = async (
  subject: CrmSubjectParams,
  params?: { limit?: number; offset?: number }
) => {
  try {
    const response = await requestWrapper.get("/crm/notes", {
      params: { ...subject, ...params },
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des notes CRM");
    return null;
  }
};

export const createCrmNoteApi = async (data: {
  salonId?: string;
  userId?: string;
  prospectId?: string;
  type?: string;
  content: string;
  status?: string | null;
  followUpAt?: string | null;
}) => {
  const response = await requestWrapper.post("/crm/notes", data);
  return response.data;
};

export const updateCrmNoteApi = async (data: {
  id: string;
  type?: string;
  content?: string;
  followUpAt?: string | null;
}) => {
  const { id, ...body } = data;
  const response = await requestWrapper.patch(`/crm/notes/${id}`, body);
  return response.data;
};

export const deleteCrmNoteApi = async (id: string) => {
  const response = await requestWrapper.delete(`/crm/notes/${id}`);
  return response.data;
};

export const getCrmFollowUpsApi = async (params?: { before?: string; limit?: number }) => {
  try {
    const response = await requestWrapper.get("/crm/follow-ups", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des relances");
    return null;
  }
};

export const forgotPasswordApi = async (email: string) => {
  try {
    const response = await requestWrapper.post("/auth/forgot-password", {
      email,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'envoi de l'email");
    return null;
  }
};

export const resetPasswordApi = async ({
  token,
  password,
}: {
  token: string;
  password: string;
}) => {
  try {
    const response = await requestWrapper.post("/auth/reset-password", {
      token,
      password,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la réinitialisation");
    return null;
  }
};

export const verifyEmailApi = async (token: string) => {
  try {
    const response = await requestWrapper.get(`/user/token/${token}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la vérification de l'email");
    return null;
  }
};

export const getUsersbyTokenApi = async (token: string) => {
  try {
    const response = await requestWrapper.get(`/user/token/${token}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'utilisateur");
    return null;
  }
};

export const getMeApi = async () => {
  try {
    const response = await requestWrapper.get("/auth/me");
    return response.data;
  } catch (error: any) {
    // ✅ Ne pas appeler handleError ici car il lance une exception
    // On veut juste logger et retourner null pour que le hook puisse gérer l'erreur
    console.error("❌ Erreur getMeApi:", {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
      config: {
        url: error.config?.url,
        method: error.config?.method,
        headers: error.config?.headers,
      },
    });

    // Si c'est une erreur 401, ne pas logger comme erreur critique
    if (error.response?.status === 401) {
      console.warn("⚠️ Non authentifié - redirection vers login nécessaire");
    }

    // Retourner null pour que React Query puisse gérer l'erreur
    return null;
  }
};

// ============================================================================
// USERS
// ============================================================================

export const getUsersApi = async () => {
  try {
    const response = await requestWrapper.get("/user");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des utilisateurs");
    return null;
  }
};

export const getUserApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/user/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'utilisateur");
    return null;
  }
};

export const createUserApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/user", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de l'utilisateur");
    return null;
  }
};

export const updateUserApi = async (data: { id: string; data: any }) => {
  try {
    const response = await requestWrapper.put(`/user/${data.id}`, data.data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de l'utilisateur");
    return null;
  }
};

export const updateUserProfileApi = async (data: any) => {
  try {
    const response = await requestWrapper.put("/user/profile", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour du profil");
    return null;
  }
};

export const deleteUserApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/user/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de l'utilisateur");
    return null;
  }
};

export const getUserSalonApi = async (userId: string) => {
  try {
    const response = await requestWrapper.get(`/user/${userId}/salon`);
    
    // Vérifier si la réponse contient des données valides
    if (!response.data || (typeof response.data === 'object' && Object.keys(response.data).length === 0)) {
      console.warn("⚠️ Réponse vide ou invalide pour getUserSalonApi:", {
        userId,
        responseData: response.data,
      });
      return null;
    }
    
    return response.data;
  } catch (error: any) {
    // ✅ Ne pas appeler handleError ici car il lance une exception
    // On veut juste logger et retourner null pour que le hook puisse gérer l'erreur
    console.error("❌ Erreur getUserSalonApi:", {
      userId,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
      config: {
        url: error.config?.url,
        method: error.config?.method,
        baseURL: error.config?.baseURL,
      },
    });

    // Retourner null pour que React Query puisse gérer l'erreur
    return null;
  }
};

export const softDeleteUserApi = async (userId: string) => {
  try {
    const response = await requestWrapper.delete(`/user/${userId}/soft-delete`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la désactivation de l'utilisateur");
    return null;
  }
};

export const bulkDeleteUsersApi = async (userIds: string[]) => {
  try {
    const response = await requestWrapper.post("/user/bulk-delete", {
      userIds,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression en masse");
    return null;
  }
};

export const getUserStatsApi = async () => {
  try {
    const response = await requestWrapper.get("/user/stats");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des statistiques");
    return null;
  }
};

export const getUserPreferencesApi = async () => {
  try {
    const response = await requestWrapper.get("/user/preferences");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des préférences");
    return null;
  }
};

export const updateUserPreferencesApi = async (data: any) => {
  try {
    const response = await requestWrapper.put("/user/preferences", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour des préférences");
    return null;
  }
};

export const contactApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/user/contact", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'envoi du message");
    return null;
  }
};

// ============================================================================
// OWNER INVITATIONS
// ============================================================================

export const inviteOwnerApi = async (data: {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  indicatif?: string;
}) => {
  try {
    // Utiliser le même format que les autres endpoints (sans /api car baseURL devrait l'inclure ou le serveur l'ajoute)
    const response = await requestWrapper.post("/user/invite-owner", data);
    return response.data;
  } catch (error: any) {
    // Ne pas appeler handleError ici car il lance une exception
    // On veut juste logger et laisser le hook gérer l'erreur
    console.error("❌ Erreur inviteOwnerApi:", {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message,
      url: error.config?.url,
      baseURL: error.config?.baseURL,
      fullURL: `${error.config?.baseURL}${error.config?.url}`,
    });
    throw error;
  }
};

export const getOwnerInvitationByTokenApi = async (token: string) => {
  try {
    // Utiliser le même format que les autres endpoints
    const response = await requestWrapper.get(`/user/invite-owner/${token}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'invitation");
    throw error;
  }
};

// ============================================================================
// INVITATION EMPLOYÉ
// ============================================================================

export interface EmployeeInvitationPreview {
  email: string;
  firstName: string | null;
  lastName: string | null;
  salonName: string;
  salonId: string;
  expiresAt: string;
  valid: boolean;
  linkMode:
    | "new"
    | "client"
    | "employee_rejoin"
    | "employee_same_salon"
    | "blocked";
  requiresPassword: boolean;
  requiresProfileForm: boolean;
  blockedMessage: string | null;
  prefillPhone: string | null;
  prefillIndicatif: string | null;
}

/** Aperçu public d'une invitation employé (GET /api/employee-invitations/token/:token). */
export const getEmployeeInvitationByTokenApi = async (token: string) => {
  try {
    const response = await requestWrapper.get(
      `/employee-invitations/token/${token}`
    );
    return response.data as {
      success: boolean;
      data: EmployeeInvitationPreview;
    };
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'invitation");
    throw error;
  }
};

/** Accepte l'invitation employé (POST /api/employee-invitations/token/:token/accept). */
export const acceptEmployeeInvitationApi = async (
  token: string,
  body: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    indicatif?: string;
    password?: string;
  }
) => {
  try {
    const response = await requestWrapper.post(
      `/employee-invitations/token/${token}/accept`,
      body
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'acceptation de l'invitation");
    throw error;
  }
};

// ============================================================================
// SALONS
// ============================================================================

export const getSalonsApi = async (params?: {
  limit?: number;
  offset?: number;
  salonType?: string;
  city?: string;
  search?: string;
  isActive?: boolean;
  isVerified?: boolean;
  visibleInApp?: boolean;
}) => {
  try {
    const response = await requestWrapper.get("/salons", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des salons");
    return null;
  }
};

export const getSalonApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/salons/${id}/detail`);
    console.log("response", response.data);
    return response.data as any;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du salon");
    return null;
  }
};

export const createSalonApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/salons", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du salon");
    return null;
  }
};

export const updateSalonApi = async (data: { id: string; data: any }) => {
  try {
    const response = await requestWrapper.put(`/salons/${data.id}`, data.data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour du salon");
    return null;
  }
};

export const deleteSalonApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/salons/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression du salon");
    return null;
  }
};

export const getMySalonApi = async () => {
  try {
    const response = await requestWrapper.get("/salons/my-salon");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de mon salon");
    return null;
  }
};

export const getSalonServicesApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/salons/${salonId}/services`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des services");
    return null;
  }
};

export const getSalonServiceByIdApi = async (
  salonId: string,
  serviceId: string
) => {
  try {
    const response = await requestWrapper.get(
      `/salons/${salonId}/services/${serviceId}`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du service");
    return null;
  }
};

export const getSalonReviewsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/salons/${salonId}/reviews`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des avis");
    return null;
  }
};

export const getSalonStatsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/salons/${salonId}/stats`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des statistiques");
    return null;
  }
};

export const searchSalonsApi = async (params: {
  query?: string;
  salonType?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  limit?: number;
  offset?: number;
}) => {
  try {
    const response = await requestWrapper.get("/salons/search", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la recherche de salons");
    return null;
  }
};

export const getNearestSalonsApi = async (params: {
  latitude: number;
  longitude: number;
  radius?: number;
  limit?: number;
}) => {
  try {
    const response = await requestWrapper.get("/salons/nearest", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des salons proches");
    return null;
  }
};

// ============================================================================
// SALON AVAILABILITY
// ============================================================================

export const getSalonAvailabilityApi = async (
  salonId: string,
  date: string
) => {
  try {
    const response = await requestWrapper.get(
      `/salons/${salonId}/availability`,
      {
        params: { date },
      }
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des disponibilités");
    return null;
  }
};

export const getSalonBookingAvailabilityApi = async (
  salonId: string,
  date: string,
  duration: number,
  options?: {
    employeeId?: string;
    assignmentMode?: "FIRST_AVAILABLE" | "SPECIFIC_EMPLOYEE";
  },
) => {
  try {
    const response = await requestWrapper.get(
      `/salons/${salonId}/booking-availability`,
      {
        params: {
          date,
          duration,
          ...(options?.employeeId ? { employeeId: options.employeeId } : {}),
          ...(options?.assignmentMode
            ? { assignmentMode: options.assignmentMode }
            : {}),
        },
      },
    );
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des disponibilités de réservation",
    );
    return null;
  }
};

export const getSalonAvailabilityRangeApi = async (
  salonId: string,
  startDate: string,
  endDate: string
) => {
  try {
    const response = await requestWrapper.get(
      `/salons/${salonId}/availability/range`,
      {
        params: { startDate, endDate },
      }
    );
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération de la plage de disponibilités"
    );
    return null;
  }
};

// ============================================================================
// BOOKINGS
// ============================================================================

export const getBookingsApi = async (params?: {
  status?: string;
  clientId?: string;
  salonId?: string;
  isHomeService?: boolean;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}) => {
  try {
    const response = await requestWrapper.get("/bookings", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des réservations");
    return null;
  }
};

export const getBookingApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/bookings/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la réservation");
    return null;
  }
};

export const createBookingApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/bookings", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la réservation");
    return null;
  }
};

export const updateBookingApi = async (data: { id: string; data: any }) => {
  try {
    const response = await requestWrapper.put(
      `/bookings/${data.id}`,
      data.data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de la réservation");
    return null;
  }
};

export const getClientBookingsApi = async (
  clientId: string,
  params?: {
    status?: string;
    limit?: number;
    offset?: number;
  }
) => {
  try {
    const response = await requestWrapper.get(`/bookings/client/${clientId}`, {
      params,
    });
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des réservations du client"
    );
    return null;
  }
};

export const getSalonBookingsApi = async (
  salonId: string,
  params?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
    employeeIds?: string; // CSV "id1,id2" attendu par le serveur
  }
) => {
  try {
    const response = await requestWrapper.get(`/bookings/salon/${salonId}`, {
      params,
    });
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des réservations du salon"
    );
    return null;
  }
};

// ============================================================================
// PAYMENTS
// ============================================================================

export const getStripeConfigApi = async () => {
  try {
    const response = await requestWrapper.get("/payments/stripe-config");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la config Stripe");
    return null;
  }
};

export const createCheckoutSessionApi = async (data: any) => {
  try {
    const response = await requestWrapper.post(
      "/payments/create-checkout-session",
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la session de paiement");
    return null;
  }
};

export const getCheckoutSessionApi = async (sessionId: string) => {
  try {
    const response = await requestWrapper.get(`/payments/session/${sessionId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la session");
    return null;
  }
};

export const createPaymentIntentApi = async (data: any) => {
  try {
    const response = await requestWrapper.post(
      "/payments/create-payment-intent",
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du PaymentIntent");
    return null;
  }
};

export const confirmPaymentApi = async (data: any) => {
  try {
    const response = await requestWrapper.post(
      "/payments/confirm-payment",
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la confirmation du paiement");
    return null;
  }
};

export const calculateTaxesApi = async (data: any) => {
  try {
    const response = await requestWrapper.post(
      "/payments/calculate-taxes",
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du calcul des taxes");
    return null;
  }
};

/**
 * Devis de paiement serveur (source unique des montants, voir kori-server
 * BookingService.computePaymentBreakdown). `subtotal` = prestations + déplacement
 * en dollars ; `products` = produits à récupérer pendant le rendez-vous.
 */
export const quotePaymentApi = async (data: {
  salonId: string;
  subtotal: number;
  province?: string;
  products?: { productId: string; quantity: number }[];
}) => {
  try {
    const response = await requestWrapper.post("/payments/quote", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du calcul du montant à payer");
    return null;
  }
};

// ============================================================================
// BOUTIQUE SALON (produits) — kori-server docs/PRODUCT_SALES.md
// ============================================================================

/** Boutique publique : `{ salesEnabled, products }`, liste vide sans Stripe Connect. */
export const getSalonProductsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/salons/${salonId}/products`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la boutique");
    return null;
  }
};

export const getProductApi = async (productId: string) => {
  try {
    const response = await requestWrapper.get(`/products/${productId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du produit");
    return null;
  }
};

/** Commande en retrait sans rendez-vous (PENDING_PAYMENT). */
export const createProductOrderApi = async (data: {
  salonId: string;
  items: { productId: string; quantity: number }[];
  clientNotes?: string;
}) => {
  try {
    const response = await requestWrapper.post("/product-orders", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la commande");
    return null;
  }
};

export const createProductOrderCheckoutApi = async (
  orderId: string,
  data: { successUrl: string; cancelUrl: string }
) => {
  try {
    const response = await requestWrapper.post(
      `/product-orders/${orderId}/checkout-session`,
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du paiement");
    return null;
  }
};

// --- Espace pro (OWNER du salon / ADMIN) ---------------------------------

/** Catalogue complet du salon, produits retirés de la vente inclus. */
export const getSalonProductsManageApi = async (salonId: string) => {
  const response = await requestWrapper.get(`/salons/${salonId}/products/manage`);
  return response.data as { success: boolean; data: { salesEnabled: boolean; products: any[] } };
};

/** Photo refusée lors d'un enregistrement produit + photos (le produit, lui, est enregistré). */
export interface ProductPhotoUploadError {
  fileName: string;
  errorCode: string;
  message: string;
}

/**
 * Corps d'un enregistrement produit : JSON seul, ou multipart `data` + `photos[]`
 * quand des photos accompagnent l'envoi (kori-server docs/PRODUCT_SALES.md).
 */
function productBody(data: object, files?: File[]) {
  if (!files?.length) return { body: data, config: undefined };
  const formData = new FormData();
  formData.append("data", JSON.stringify(data));
  files.forEach((file) => formData.append("photos", file));
  return { body: formData, config: { headers: { "Content-Type": "multipart/form-data" } } };
}

/** Création d'un produit, avec ses photos si fournies (produit d'abord, photos ensuite). */
export const createProductApi = async (salonId: string, data: object, files?: File[]) => {
  const { body, config } = productBody(data, files);
  const response = await requestWrapper.post(`/salons/${salonId}/products`, body, config);
  return response.data as { success: boolean; data: any & { photoErrors?: ProductPhotoUploadError[] } };
};

/** Modification d'un produit, avec de nouvelles photos si fournies (même contrat que la création). */
export const updateProductApi = async (productId: string, data: object, files?: File[]) => {
  const { body, config } = productBody(data, files);
  const response = await requestWrapper.put(`/products/${productId}`, body, config);
  return response.data as { success: boolean; data: any & { photoErrors?: ProductPhotoUploadError[] } };
};

/** Supprime un produit jamais commandé ; sinon le retire de la vente (`deactivated`). */
export const deleteProductApi = async (productId: string) => {
  const response = await requestWrapper.delete(`/products/${productId}`);
  return response.data as { success: boolean; data: { deleted: boolean; deactivated: boolean } };
};

export const uploadProductPhotoApi = async (productId: string, file: File) => {
  const formData = new FormData();
  formData.append("photo", file);
  const response = await requestWrapper.post(`/products/${productId}/photos`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data as { success: boolean; data: any };
};

export const deleteProductPhotoApi = async (productId: string, photoId: string) => {
  const response = await requestWrapper.delete(`/products/${productId}/photos/${photoId}`);
  return response.data as { success: boolean; data: any };
};

/** Commandes payées du salon (paniers abandonnés masqués) ; `status` pour filtrer. */
export const getSalonProductOrdersApi = async (salonId: string, status?: string) => {
  const response = await requestWrapper.get(`/salons/${salonId}/product-orders`, {
    params: status ? { status } : undefined,
  });
  return response.data as { success: boolean; data: any[] };
};

export const updateProductOrderStatusApi = async (
  orderId: string,
  action: "ready" | "picked-up" | "cancel"
) => {
  const response = await requestWrapper.post(`/product-orders/${orderId}/${action}`);
  return response.data as { success: boolean; data: any };
};

export const getProductOrderApi = async (orderId: string) => {
  try {
    const response = await requestWrapper.get(`/product-orders/${orderId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la commande");
    return null;
  }
};

// ============================================================================
// SALON SERVICES
// ============================================================================

export const getSalonServicesListApi = async (params?: {
  salonId?: string;
  categoryId?: string;
  isActive?: boolean;
}) => {
  try {
    const response = await requestWrapper.get("/salon-services", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des services");
    return null;
  }
};

export const getSalonServiceApi = async (salonId: string, serviceId: string) => {
  try {
    const response = await requestWrapper.get(
      `/salons/${salonId}/services/${serviceId}`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du service");
    return null;
  }
};

export const createSalonServiceApi = async (data: { salonId: string } & Record<string, any>) => {
  try {
    // salonId fait partie de l'URL côté serveur (/salons/:salonId/services)
    const { salonId, ...body } = data;
    const response = await requestWrapper.post(
      `/salons/${salonId}/services`,
      body
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du service");
    return null;
  }
};

export const updateSalonServiceApi = async (data: {
  salonId: string;
  serviceId: string;
  data: any;
}) => {
  try {
    const response = await requestWrapper.patch(
      `/salons/${data.salonId}/services/${data.serviceId}`,
      data.data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour du service");
    return null;
  }
};

export const reactivateSalonServiceApi = async (data: {
  salonId: string;
  serviceId: string;
}) => {
  try {
    const response = await requestWrapper.patch(
      `/salons/${data.salonId}/services/${data.serviceId}/reactivate`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la réactivation du service");
    return null;
  }
};

export const deleteSalonServiceApi = async (data: {
  salonId: string;
  serviceId: string;
}) => {
  try {
    const response = await requestWrapper.delete(
      `/salons/${data.salonId}/services/${data.serviceId}`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression du service");
    return null;
  }
};

// ============================================================================
// SERVICE OPTIONS
// ============================================================================

export const getServiceOptionsApi = async (params?: {
  serviceId?: string;
  salonId?: string;
  optionType?: string;
}) => {
  try {
    const response = await requestWrapper.get("/service-options", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des options");
    return null;
  }
};

export const getServiceOptionApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/service-options/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'option");
    return null;
  }
};

export const createServiceOptionApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/service-options", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de l'option");
    return null;
  }
};

export const updateServiceOptionApi = async (data: {
  id: string;
  data: any;
}) => {
  try {
    const response = await requestWrapper.put(
      `/service-options/${data.id}`,
      data.data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de l'option");
    return null;
  }
};

export const deleteServiceOptionApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/service-options/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de l'option");
    return null;
  }
};

export const bulkCreateServiceOptionsApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/service-options/bulk", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création en masse des options");
    return null;
  }
};

// ============================================================================
// SERVICE CATEGORIES
// ============================================================================

export const getServiceCategoriesApi = async () => {
  try {
    const response = await requestWrapper.get("/service-categories");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des catégories");
    return null;
  }
};

export const createServiceCategoryApi = async (data: {
  name: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
}) => {
  try {
    const response = await requestWrapper.post("/service-categories", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la catégorie");
    return null;
  }
};

export const updateServiceCategoryApi = async (data: {
  id: string;
  updates: {
    name?: string;
    description?: string;
    icon?: string;
    isActive?: boolean;
  };
}) => {
  try {
    const response = await requestWrapper.put(
      `/service-categories/${data.id}`,
      data.updates
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de la catégorie");
    return null;
  }
};

export const deleteServiceCategoryApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/service-categories/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de la catégorie");
    return null;
  }
};

// ============================================================================
// DEFAULT SERVICES
// ============================================================================

export const getDefaultServicesApi = async (params?: {
  salonType?: string;
  categoryId?: string;
  group?: string;
}) => {
  try {
    const response = await requestWrapper.get("/default-services", { params });
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des services par défaut"
    );
    return null;
  }
};

export const applyDefaultServicesApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.post(
      `/default-services/apply/${salonId}`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'application des services par défaut");
    return null;
  }
};

export const createDefaultServiceApi = async (data: {
  name: string;
  description?: string;
  duration: number;
  categoryId: string;
  salonType: string;
  group: string;
  hasThicknessOptions?: boolean;
  requiresExtensions?: boolean;
  availableLocations?: string[];
  isActive?: boolean;
}) => {
  try {
    const response = await requestWrapper.post("/default-services", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du service");
    return null;
  }
};

export const deleteDefaultServiceApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/default-services/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression du service");
    return null;
  }
};

export const updateDefaultServiceApi = async (data: {
  id: string;
  updates: {
    name?: string;
    description?: string;
    duration?: number;
    isActive?: boolean;
    categoryId?: string;
    salonType?: string;
    group?: string;
    hasThicknessOptions?: boolean;
    requiresExtensions?: boolean;
    availableLocations?: string[];
  };
}) => {
  try {
    const response = await requestWrapper.put(
      `/default-services/${data.id}`,
      data.updates
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour du service");
    return null;
  }
};

// ============================================================================
// REVIEWS
// ============================================================================

export const getReviewsApi = async (params?: {
  salonId?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}) => {
  try {
    const response = await requestWrapper.get("/reviews", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des avis");
    return null;
  }
};

export const getReviewApi = async (id: string) => {
  try {
    const response = await requestWrapper.get(`/reviews/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de l'avis");
    return null;
  }
};

export const createReviewApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/reviews", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de l'avis");
    return null;
  }
};

export const updateReviewApi = async (data: { id: string; data: any }) => {
  try {
    const response = await requestWrapper.put(`/reviews/${data.id}`, data.data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de l'avis");
    return null;
  }
};

export const deleteReviewApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/reviews/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de l'avis");
    return null;
  }
};

export const reportReviewApi = async (id: string, data: any) => {
  try {
    const response = await requestWrapper.post(`/reviews/${id}/report`, data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du signalement de l'avis");
    return null;
  }
};

// ============================================================================
// RATINGS
// ============================================================================

export const createRatingApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/ratings", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la note");
    return null;
  }
};

export const getSalonRatingsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/ratings/salon/${salonId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des notes");
    return null;
  }
};

export const getSalonRatingStatsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(
      `/ratings/salon/${salonId}/stats`
    );
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des statistiques de notes"
    );
    return null;
  }
};

// ============================================================================
// PHOTOS
// ============================================================================

export const uploadSalonPhotoApi = async (salonId: string, file: File) => {
  const formData = new FormData();
  formData.append("photo", file);

  try {
    const response = await requestWrapper.post(
      `/photos/salon/${salonId}/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'upload de la photo");
    return null;
  }
};

export const uploadServicePhotoApi = async (serviceId: string, file: File) => {
  const formData = new FormData();
  formData.append("photo", file);

  try {
    const response = await requestWrapper.post(
      `/photos/service/${serviceId}/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'upload de la photo");
    return null;
  }
};

export const getSalonPhotosApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(`/photos/salon/${salonId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des photos");
    return null;
  }
};

export const deleteSalonPhotoApi = async (photoId: string) => {
  try {
    const response = await requestWrapper.delete(`/photos/salon/${photoId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de la photo");
    return null;
  }
};

/**
 * Espace pro « Mon salon » : photos du salon. Erreurs axios brutes (lues par l'écran).
 * Nom de fichier rendu unique : la clé S3 reprend le nom d'origine, deux « IMG_0001.jpg »
 * s'écraseraient (et supprimer l'une effacerait l'autre).
 */
export const uploadSalonPhotoProApi = async (salonId: string, file: File, isMain = false) => {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const formData = new FormData();
  formData.append("photo", file, `salon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
  if (isMain) formData.append("isMain", "true");
  const response = await requestWrapper.post(`/photos/salon/${salonId}/upload`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data as { success: boolean; data: any };
};

export const setMainSalonPhotoApi = async (salonId: string, photoId: string) => {
  const response = await requestWrapper.put(`/photos/salon/${salonId}/main/${photoId}`);
  return response.data as { success: boolean; data: any };
};

export const deleteSalonPhotoProApi = async (photoId: string) => {
  const response = await requestWrapper.delete(`/photos/salon/${photoId}`);
  return response.data as { success: boolean; data: any };
};

export const uploadBookingPhotoApi = async (bookingId: string, file: File) => {
  const formData = new FormData();
  formData.append("photo", file);

  try {
    const response = await requestWrapper.post(
      `/photos/booking/${bookingId}/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'upload de la photo de référence");
    return null;
  }
};

// ============================================================================
// STATS
// ============================================================================

export const getAdminStatsApi = async (params?: {
  startDate?: string;
  endDate?: string;
}) => {
  try {
    const response = await requestWrapper.get("/stats/admin", { params });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des statistiques admin");
    return null;
  }
};

export const getTopServicesApi = async (params?: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}) => {
  try {
    const response = await requestWrapper.get("/stats/admin/top-services", {
      params,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des top services");
    return null;
  }
};

export const getTopSalonsApi = async (params?: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}) => {
  try {
    const response = await requestWrapper.get("/stats/admin/top-salons", {
      params,
    });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des top salons");
    return null;
  }
};

export const getRevenueEvolutionApi = async (params?: {
  startDate?: string;
  endDate?: string;
}) => {
  try {
    const response = await requestWrapper.get(
      "/stats/admin/revenue-evolution",
      {
        params,
      }
    );
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération de l'évolution des revenus"
    );
    return null;
  }
};

export const getSalonPopularServicesApi = async (
  salonId: string,
  limit = 5
) => {
  try {
    const response = await requestWrapper.get(
      `/stats/salon/${salonId}/popular-services`,
      { params: { limit } }
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des services populaires");
    return null;
  }
};

export const getSalonDashboardStatsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(
      `/stats/salon/${salonId}/dashboard`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des statistiques");
    return null;
  }
};

export const getSalonMonthlyRevenueApi = async (
  salonId: string,
  params?: { year?: number; month?: number }
) => {
  try {
    const response = await requestWrapper.get(
      `/stats/salon/${salonId}/monthly-revenue`,
      { params }
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du revenu mensuel");
    return null;
  }
};

// ============================================================================
// CANCELLATIONS
// ============================================================================

export const cancelBookingApi = async (bookingId: string, data: any) => {
  try {
    const response = await requestWrapper.post(
      `/cancellations/${bookingId}/cancel`,
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de l'annulation");
    return null;
  }
};

export const markBookingAsNoShowApi = async (bookingId: string) => {
  try {
    const response = await requestWrapper.post(
      `/cancellations/${bookingId}/no-show`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du marquage comme no-show");
    return null;
  }
};

// ============================================================================
// SALON HOLIDAYS
// ============================================================================

export const getSalonHolidaysApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(
      `/salon-holidays/salon/${salonId}`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des vacances");
    return null;
  }
};

export const createSalonHolidayApi = async (data: any) => {
  try {
    const response = await requestWrapper.post("/salon-holidays", data);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création de la vacance");
    return null;
  }
};

export const updateSalonHolidayApi = async (data: {
  id: string;
  data: any;
}) => {
  try {
    const response = await requestWrapper.put(
      `/salon-holidays/${data.id}`,
      data.data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de la vacance");
    return null;
  }
};

export const deleteSalonHolidayApi = async (id: string) => {
  try {
    const response = await requestWrapper.delete(`/salon-holidays/${id}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la suppression de la vacance");
    return null;
  }
};

// ============================================================================
// PAYOUTS
// ============================================================================

export const getBookingPayoutApi = async (bookingId: string) => {
  try {
    const response = await requestWrapper.get(`/payouts/booking/${bookingId}`);
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du paiement");
    return null;
  }
};

export const processBookingPayoutApi = async (bookingId: string) => {
  try {
    const response = await requestWrapper.post(
      `/payouts/booking/${bookingId}/process`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du traitement du paiement");
    return null;
  }
};

export const getSalonPendingPayoutsApi = async (salonId: string) => {
  try {
    const response = await requestWrapper.get(
      `/payouts/salon/${salonId}/pending`
    );
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des paiements en attente"
    );
    return null;
  }
};

// ============================================================================
// APP CONFIG (versions, maintenance, support)
// ============================================================================

export const getAppConfigApi = async () => {
  try {
    const response = await requestWrapper.get("/config");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la configuration");
    return null;
  }
};

export const getConfigsByCategoryApi = async (category: string) => {
  try {
    const response = await requestWrapper.get(`/config/category/${category}`);
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de la récupération des configurations par catégorie"
    );
    return null;
  }
};

export const updateConfigApi = async (key: string, value: string) => {
  try {
    const response = await requestWrapper.put(`/config/${key}`, { value });
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de la configuration");
    throw error;
  }
};

export const initializeConfigsApi = async () => {
  try {
    const response = await requestWrapper.post("/config/initialize");
    return response.data;
  } catch (error) {
    handleError(
      error,
      "Erreur lors de l'initialisation des configurations par défaut"
    );
    throw error;
  }
};

export const clearConfigCacheApi = async () => {
  try {
    const response = await requestWrapper.post("/config/clear-cache");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors du vidage du cache");
    throw error;
  }
};

// ============================================================================
// PLATFORM CONFIG
// ============================================================================

export const getPlatformConfigApi = async () => {
  try {
    const response = await requestWrapper.get("/platform-config");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération de la configuration");
    return null;
  }
};

export const updatePlatformConfigApi = async (data: {
  id: string;
  data: any;
}) => {
  try {
    const response = await requestWrapper.put(
      `/platform-config/${data.id}`,
      data.data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la mise à jour de la configuration");
    return null;
  }
};

// ============================================================================
// STRIPE CONNECT
// ============================================================================

export const createStripeConnectAccountApi = async (data: any) => {
  try {
    const response = await requestWrapper.post(
      "/stripe-connect/accounts",
      data
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la création du compte Stripe Connect");
    return null;
  }
};

export const getStripeConnectAccountStatusApi = async (accountId: string) => {
  try {
    const response = await requestWrapper.get(
      `/stripe-connect/accounts/${accountId}/status`
    );
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération du statut");
    return null;
  }
};

// Parcours propriétaire (espace pro web) : le salon est déduit du compte connecté.
// Les erreurs remontent telles quelles (errorCode lu par la page Encaissement).

export const getMyStripeAccountApi = async () => {
  const response = await requestWrapper.get("/stripe-connect/me");
  return response.data as { success: boolean; data: unknown };
};

export const startMyStripeOnboardingApi = async (data: {
  returnUrl: string;
  refreshUrl: string;
}) => {
  const response = await requestWrapper.post("/stripe-connect/me/onboarding", data);
  return response.data as { success: boolean; data: { url: string; expiresAt: number } };
};

export const openMyStripeDashboardApi = async () => {
  const response = await requestWrapper.post("/stripe-connect/me/dashboard");
  return response.data as { success: boolean; data: { url: string } };
};

// ============================================================================
// SALON TYPES
// ============================================================================

export const getSalonTypesApi = async () => {
  try {
    const response = await requestWrapper.get("/salon-types");
    return response.data;
  } catch (error) {
    handleError(error, "Erreur lors de la récupération des types de salon");
    return null;
  }
};

// ============================================================================
// Mini-site salon (docs/SALON_MINI_SITE.md côté serveur)
// Les erreurs sont relancées telles quelles : l'éditeur lit `errorCode`/`message`.
// ============================================================================

export interface SalonSiteInput {
  template?: string;
  colorTheme?: string;
  /** LIGHT | DARK | AUTO (suit l'appareil du visiteur). */
  appearance?: string;
  primaryColor?: string;
  secondaryColor?: string;
  font?: string;
  showLogo?: boolean;
  tagline?: string | null;
  isPublished?: boolean;
}

export const getSalonSiteApi = async (salonId: string) => {
  const response = await requestWrapper.get(`/salons/${salonId}/site`);
  return response.data as { success: boolean; data: any | null };
};

export const updateSalonSiteApi = async (salonId: string, data: SalonSiteInput) => {
  const response = await requestWrapper.put(`/salons/${salonId}/site`, data);
  return response.data as { success: boolean; data: any };
};

export const uploadSalonSiteLogoApi = async (salonId: string, file: File) => {
  const formData = new FormData();
  formData.append("logo", file);
  const response = await requestWrapper.post(`/salons/${salonId}/site/logo`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data as { success: boolean; data: any };
};

export const deleteSalonSiteLogoApi = async (salonId: string) => {
  const response = await requestWrapper.delete(`/salons/${salonId}/site/logo`);
  return response.data as { success: boolean; data: any };
};
