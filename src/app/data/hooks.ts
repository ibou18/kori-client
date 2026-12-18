/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  GET_BOOKING,
  GET_BOOKINGS,
  GET_DEFAULT_SERVICES,
  GET_MY_SALON,
  GET_PAYOUTS,
  GET_PLATFORM_CONFIG,
  GET_ADMIN_ACQUISITION_SALONS,
  GET_ADMIN_ACQUISITION_SUMMARY,
  GET_ADMIN_SHORT_LINKS,
  GET_PROSPECTS,
  GET_CRM_NOTES,
  GET_CRM_FOLLOW_UPS,
  GET_RATINGS,
  GET_REVIEW,
  GET_REVIEWS,
  GET_SALON,
  GET_SALON_AVAILABILITY,
  GET_SALON_BOOKING_AVAILABILITY,
  GET_SALON_DASHBOARD_STATS,
  GET_SALON_HOLIDAYS,
  GET_SALON_PHOTOS,
  GET_SALON_RATING_STATS,
  GET_SALON_SERVICE,
  GET_SALON_SERVICES,
  GET_SALON_STATS,
  GET_SALON_TYPES,
  GET_SALONS,
  GET_SERVICE_CATEGORIES,
  GET_SERVICE_OPTIONS,
  GET_STRIPE_CONFIG,
  GET_USERS,
} from "@/shared/constantes";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { OnboardingStage } from "./services";
import {
  applyDefaultServicesApi,
  bulkCreateServiceOptionsApi,
  bulkDeleteUsersApi,
  calculateTaxesApi,
  // Cancellations
  cancelBookingApi,
  confirmPaymentApi,
  contactApi,
  createBookingApi,
  createCheckoutSessionApi,
  createDefaultServiceApi,
  createPaymentIntentApi,
  // Ratings
  createRatingApi,
  createReviewApi,
  createSalonApi,
  createSalonHolidayApi,
  createSalonServiceApi,
  createServiceCategoryApi,
  createServiceOptionApi,
  // Stripe Connect
  createStripeConnectAccountApi,
  createUserApi,
  deleteDefaultServiceApi,
  deleteReviewApi,
  deleteSalonApi,
  deleteSalonHolidayApi,
  deleteSalonPhotoApi,
  deleteSalonServiceApi,
  deleteServiceCategoryApi,
  deleteServiceOptionApi,
  deleteUserApi,
  forgotPasswordApi,
  // Stats
  getAdminAcquisitionSalonsApi,
  getAdminAcquisitionSummaryApi,
  getAdminShortLinksApi,
  getAdminStatsApi,
  getBookingApi,
  // Payouts
  getBookingPayoutApi,
  // Bookings
  getBookingsApi,
  getCheckoutSessionApi,
  getClientBookingsApi,
  // Default Services
  getDefaultServicesApi,
  getMeApi,
  getMySalonApi,
  getNearestSalonsApi,
  getOwnerInvitationByTokenApi,
  getEmployeeInvitationByTokenApi,
  acceptEmployeeInvitationApi,
  // App Config (versions, maintenance, support)
  clearConfigCacheApi,
  getAppConfigApi,
  getConfigsByCategoryApi,
  initializeConfigsApi,
  updateConfigApi,
  // Platform Config
  getPlatformConfigApi,
  // CRM
  createCrmNoteApi,
  deleteCrmNoteApi,
  getCrmFollowUpsApi,
  getCrmNotesApi,
  updateCrmNoteApi,
  // Prospects
  getProspectByIdApi,
  getProspectsApi,
  getProspectsToContactApi,
  importMetaLeadsApi,
  createManualProspectApi,
  sendNurtureTestApi,
  getNurtureStatusApi,
  getAdminOnboardingApi,
  getAdminSalonOnboardingApi,
  getRevenueEvolutionApi,
  getReviewApi,
  // Reviews
  getReviewsApi,
  getSalonApi,
  // Salon Availability
  getSalonAvailabilityApi,
  getSalonAvailabilityRangeApi,
  getSalonBookingAvailabilityApi,
  getSalonBookingsApi,
  getSalonDashboardStatsApi,
  getSalonPopularServicesApi,
  // Salon Holidays
  getSalonHolidaysApi,
  getSalonMonthlyRevenueApi,
  getSalonPendingPayoutsApi,
  getSalonPhotosApi,
  getSalonRatingsApi,
  getSalonRatingStatsApi,
  getSalonReviewsApi,
  // Salons
  getSalonsApi,
  getSalonServiceApi,
  getSalonServicesApi,
  // Salon Services
  getSalonServicesListApi,
  getSalonStatsApi,
  // Salon Types
  getSalonTypesApi,
  // Service Categories
  getServiceCategoriesApi,
  getServiceOptionApi,
  // Service Options
  getServiceOptionsApi,
  // Payments
  getStripeConfigApi,
  getStripeConnectAccountStatusApi,
  getTopSalonsApi,
  getTopServicesApi,
  getUserApi,
  getUserPreferencesApi,
  getUserSalonApi,
  // Users
  getUsersApi,
  getUsersbyTokenApi,
  getUserStatsApi,
  // Owner Invitations
  inviteOwnerApi,
  // Auth
  loginApi,
  markBookingAsNoShowApi,
  processBookingPayoutApi,
  reactivateSalonServiceApi,
  registerApi,
  registerSalonApi,
  reportReviewApi,
  resetPasswordApi,
  searchSalonsApi,
  softDeleteUserApi,
  updateBookingApi,
  updateDefaultServiceApi,
  updatePlatformConfigApi,
  // Prospects
  updateProspectStatusApi,
  updateReviewApi,
  updateSalonApi,
  updateSalonHolidayApi,
  updateSalonServiceApi,
  updateServiceCategoryApi,
  updateServiceOptionApi,
  updateUserApi,
  updateUserPreferencesApi,
  uploadSalonImagesApi,
  updateUserProfileApi,
  // Photos
  uploadSalonPhotoApi,
  uploadServicePhotoApi,
  verifyEmailApi,
  // Mini-site salon
  deleteSalonSiteLogoApi,
  getSalonSiteApi,
  updateSalonSiteApi,
  uploadSalonSiteLogoApi,
  type SalonSiteInput,
} from "./services";

// ============================================================================
// AUTHENTICATION HOOKS
// ============================================================================

export const useLogin = () => {
  return useMutation({
    mutationFn: loginApi,
    onSuccess: () => {
      toast.success("Connexion réussie !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la connexion");
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Inscription réussie !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'inscription");
    },
  });
};

export const useRegisterSalon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerSalonApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
      toast.success("Inscription du salon réussie !");
    },
    onError: (error: any) => {
      // Utiliser le message formaté si disponible, sinon le message d'erreur standard
      const errorMessage =
        error?.formattedMessage ||
        error?.errorDetails?.message ||
        error?.message ||
        "Erreur lors de l'inscription du salon";
      toast.error(errorMessage);
    },
  });
};

export const useForgotPassword = () => {
  return useMutation({
    mutationFn: forgotPasswordApi,
    onSuccess: () => {
      toast.success("Email de réinitialisation envoyé !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'envoi de l'email");
    },
  });
};

export const useResetPassword = () => {
  return useMutation({
    mutationFn: resetPasswordApi,
    onSuccess: () => {
      toast.success("Mot de passe réinitialisé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la réinitialisation");
    },
  });
};

export const useVerifyEmail = (token: string | null) => {
  return useQuery({
    queryKey: ["verify-email", token],
    queryFn: () => verifyEmailApi(token!),
    enabled: !!token,
    retry: false,
  });
};

export const useGetUsersbyToken = (token: string | null) => {
  return useQuery({
    queryKey: ["user-by-token", token],
    queryFn: () => getUsersbyTokenApi(token!),
    enabled: !!token,
    retry: false,
  });
};

export const useGetMe = () => {
  return useQuery({
    queryKey: ["me"],
    queryFn: getMeApi,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: (failureCount, error: any) => {
      // ✅ Ne pas réessayer si c'est une erreur 401 (non authentifié)
      if (error?.response?.status === 401) {
        return false;
      }
      // Réessayer une seule fois pour les autres erreurs
      return failureCount < 1;
    },
    retryOnMount: false,
    refetchOnWindowFocus: false,
  });
};

// ============================================================================
// USERS HOOKS
// ============================================================================

export const useGetUsers = () => {
  return useQuery({
    queryKey: [GET_USERS],
    queryFn: getUsersApi,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
    refetchOnWindowFocus: false,
  });
};

export const useGetUser = (id: string) => {
  return useQuery({
    queryKey: [GET_USERS, id],
    queryFn: () => getUserApi(id),
    enabled: !!id,
    retry: 2,
    refetchOnWindowFocus: true,
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUserApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Utilisateur créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      queryClient.invalidateQueries({ queryKey: [GET_USERS, variables.id] });
      // Invalider aussi les queries user-salon au cas où l'utilisateur est un OWNER
      queryClient.invalidateQueries({ queryKey: ["user-salon"] });
      toast.success("Utilisateur mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useUpdateUserProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserProfileApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success("Profil mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUserApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Utilisateur supprimé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useBulkDeleteUsers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bulkDeleteUsersApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Utilisateurs supprimés avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression en masse");
    },
  });
};

export const useGetUserSalon = (userId: string | null) => {
  return useQuery({
    queryKey: ["user-salon", userId],
    queryFn: () => getUserSalonApi(userId!),
    enabled: !!userId,
    retry: false,
  });
};

export const useSoftDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: softDeleteUserApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      // Invalider aussi les queries salon pour mettre à jour les données
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
      queryClient.invalidateQueries({ queryKey: ["user-salon"] });
      toast.success("Utilisateur et salon désactivés avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la désactivation");
    },
  });
};

export const useGetUserStats = () => {
  return useQuery({
    queryKey: ["user-stats"],
    queryFn: getUserStatsApi,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// ============================================================================
// OWNER INVITATIONS HOOKS
// ============================================================================

export const useInviteOwner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: inviteOwnerApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Invitation envoyée avec succès !");
    },
    onError: (error: any) => {
      console.error("❌ Erreur useInviteOwner:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error?.formattedMessage ||
        error?.message ||
        "Erreur lors de l'envoi de l'invitation";
      toast.error(errorMessage);
    },
  });
};

export const useGetOwnerInvitationByToken = (token: string | null) => {
  return useQuery({
    queryKey: ["owner-invitation", token],
    queryFn: () => getOwnerInvitationByTokenApi(token!),
    enabled: !!token,
    retry: false,
  });
};

export const useGetEmployeeInvitationByToken = (token: string | null) => {
  return useQuery({
    queryKey: ["employee-invitation", token],
    queryFn: () => getEmployeeInvitationByTokenApi(token!),
    enabled: !!token,
    retry: false,
  });
};

export const useAcceptEmployeeInvitation = (token: string) => {
  return useMutation({
    mutationFn: (body: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      indicatif?: string;
      password?: string;
    }) => acceptEmployeeInvitationApi(token, body),
    onError: (error: any) => {
      const errorMessage =
        error?.formattedMessage ||
        error?.errorDetails?.message ||
        error?.message ||
        "Erreur lors de l'acceptation de l'invitation";
      toast.error(errorMessage);
    },
  });
};

export const useGetUserPreferences = () => {
  return useQuery({
    queryKey: ["user-preferences"],
    queryFn: getUserPreferencesApi,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useUpdateUserPreferences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserPreferencesApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-preferences"] });
      toast.success("Préférences mises à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useContact = () => {
  return useMutation({
    mutationFn: contactApi,
    onSuccess: () => {
      toast.success("Message envoyé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'envoi");
    },
  });
};

export const useSendMail = () => {
  return useMutation({
    mutationFn: contactApi,
    onSuccess: () => {
      toast.success("Message envoyé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'envoi");
    },
  });
};

// ============================================================================
// SALONS HOOKS
// ============================================================================

export const useGetSalons = (params?: {
  limit?: number;
  offset?: number;
  salonType?: string;
  city?: string;
  search?: string;
  isActive?: boolean;
  isVerified?: boolean;
  visibleInApp?: boolean;
}) => {
  return useQuery({
    queryKey: [GET_SALONS, params],
    queryFn: () => getSalonsApi(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });
};

export const useGetSalon = (id: string) => {
  return useQuery({
    queryKey: [GET_SALON, id],
    queryFn: () => getSalonApi(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });
};

export const useCreateSalon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSalonApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
      queryClient.invalidateQueries({ queryKey: [GET_MY_SALON] });
      toast.success("Salon créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateSalon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSalonApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON, variables.id] });
      queryClient.invalidateQueries({ queryKey: [GET_MY_SALON] });
      // Invalider aussi les queries user-salon pour mettre à jour le tableau admin
      queryClient.invalidateQueries({ queryKey: ["user-salon"] });
      // Invalider GET_USERS pour mettre à jour le tableau des utilisateurs
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
      toast.success("Salon mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteSalon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSalonApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
      queryClient.invalidateQueries({ queryKey: [GET_MY_SALON] });
      toast.success("Salon supprimé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useGetMySalon = () => {
  return useQuery({
    queryKey: [GET_MY_SALON],
    queryFn: getMySalonApi,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });
};

export const useGetSalonServices = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_SERVICES, salonId],
    queryFn: () => getSalonServicesApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetSalonReviews = (salonId: string) => {
  return useQuery({
    queryKey: [GET_REVIEWS, salonId],
    queryFn: () => getSalonReviewsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetSalonStats = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_STATS, salonId],
    queryFn: () => getSalonStatsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useSearchSalons = (params: {
  query?: string;
  salonType?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  limit?: number;
  offset?: number;
}) => {
  return useQuery({
    queryKey: [GET_SALONS, "search", params],
    queryFn: () => searchSalonsApi(params),
    enabled: !!(params.query || params.city || params.latitude),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useGetNearestSalons = (params: {
  latitude: number;
  longitude: number;
  radius?: number;
  limit?: number;
}) => {
  return useQuery({
    queryKey: [GET_SALONS, "nearest", params],
    queryFn: () => getNearestSalonsApi(params),
    enabled: !!params.latitude && !!params.longitude,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

// ============================================================================
// SALON AVAILABILITY HOOKS
// ============================================================================

export const useGetSalonAvailability = (salonId: string, date: string) => {
  return useQuery({
    queryKey: [GET_SALON_AVAILABILITY, salonId, date],
    queryFn: () => getSalonAvailabilityApi(salonId, date),
    enabled: !!salonId && !!date,
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useGetSalonBookingAvailability = (
  salonId: string,
  date: string,
  duration: number,
) => {
  return useQuery({
    queryKey: [GET_SALON_BOOKING_AVAILABILITY, salonId, date, duration],
    queryFn: () => getSalonBookingAvailabilityApi(salonId, date, duration),
    enabled: !!salonId && !!date && !!duration,
    staleTime: 1000 * 60, // 1 minute
  });
};

export const useGetSalonAvailabilityRange = (
  salonId: string,
  startDate: string,
  endDate: string,
) => {
  return useQuery({
    queryKey: [GET_SALON_AVAILABILITY, salonId, "range", startDate, endDate],
    queryFn: () => getSalonAvailabilityRangeApi(salonId, startDate, endDate),
    enabled: !!salonId && !!startDate && !!endDate,
    staleTime: 1000 * 60, // 1 minute
  });
};

// ============================================================================
// BOOKINGS HOOKS
// ============================================================================

export const useGetBookings = (params?: {
  status?: string;
  clientId?: string;
  salonId?: string;
  isHomeService?: boolean;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}) => {
  return useQuery({
    queryKey: [GET_BOOKINGS, params],
    queryFn: () => getBookingsApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetBooking = (id: string) => {
  return useQuery({
    queryKey: [GET_BOOKING, id],
    queryFn: () => getBookingApi(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBookingApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_BOOKINGS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON_DASHBOARD_STATS] });
      toast.success("Réservation créée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateBookingApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_BOOKINGS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON_DASHBOARD_STATS] });
      queryClient.invalidateQueries({ queryKey: [GET_BOOKING, variables.id] });
      toast.success("Réservation mise à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useGetClientBookings = (
  clientId: string,
  params?: {
    status?: string;
    limit?: number;
    offset?: number;
  },
) => {
  return useQuery({
    queryKey: [GET_BOOKINGS, "client", clientId, params],
    queryFn: () => getClientBookingsApi(clientId, params),
    enabled: !!clientId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useGetSalonBookings = (
  salonId: string,
  params?: {
    status?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
    offset?: number;
    employeeIds?: string; // CSV "id1,id2" attendu par le serveur
  },
) => {
  return useQuery({
    queryKey: [GET_BOOKINGS, "salon", salonId, params],
    queryFn: () => getSalonBookingsApi(salonId, params),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

// ============================================================================
// PAYMENTS HOOKS
// ============================================================================

export const useGetStripeConfig = () => {
  return useQuery({
    queryKey: [GET_STRIPE_CONFIG],
    queryFn: getStripeConfigApi,
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

export const useCreateCheckoutSession = () => {
  return useMutation({
    mutationFn: createCheckoutSessionApi,
    onSuccess: () => {
      toast.success("Session de paiement créée !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useGetCheckoutSession = (sessionId: string) => {
  return useQuery({
    queryKey: ["checkout-session", sessionId],
    queryFn: () => getCheckoutSessionApi(sessionId),
    enabled: !!sessionId,
  });
};

export const useCreatePaymentIntent = () => {
  return useMutation({
    mutationFn: createPaymentIntentApi,
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useConfirmPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: confirmPaymentApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_BOOKINGS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON_DASHBOARD_STATS] });
      toast.success("Paiement confirmé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la confirmation");
    },
  });
};

export const useCalculateTaxes = () => {
  return useMutation({
    mutationFn: calculateTaxesApi,
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors du calcul");
    },
  });
};

// ============================================================================
// SALON SERVICES HOOKS
// ============================================================================

export const useGetSalonServicesList = (params?: {
  salonId?: string;
  categoryId?: string;
  isActive?: boolean;
}) => {
  return useQuery({
    queryKey: [GET_SALON_SERVICES, params],
    queryFn: () => getSalonServicesListApi(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetSalonService = (salonId: string, serviceId: string) => {
  return useQuery({
    queryKey: [GET_SALON_SERVICE, salonId, serviceId],
    queryFn: () => getSalonServiceApi(salonId, serviceId),
    enabled: !!salonId && !!serviceId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCreateSalonService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSalonServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      toast.success("Service créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateSalonService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSalonServiceApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      queryClient.invalidateQueries({
        queryKey: [GET_SALON_SERVICE, variables.serviceId],
      });
      toast.success("Service mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useReactivateSalonService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reactivateSalonServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      toast.success("Service réactivé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la réactivation");
    },
  });
};

export const useDeleteSalonService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSalonServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      toast.success("Service supprimé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

// ============================================================================
// SERVICE OPTIONS HOOKS
// ============================================================================

export const useGetServiceOptions = (params?: {
  serviceId?: string;
  salonId?: string;
  optionType?: string;
}) => {
  return useQuery({
    queryKey: [GET_SERVICE_OPTIONS, params],
    queryFn: () => getServiceOptionsApi(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetServiceOption = (id: string) => {
  return useQuery({
    queryKey: [GET_SERVICE_OPTIONS, id],
    queryFn: () => getServiceOptionApi(id),
    enabled: !!id,
  });
};

export const useCreateServiceOption = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createServiceOptionApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_OPTIONS] });
      toast.success("Option créée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateServiceOption = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateServiceOptionApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_OPTIONS] });
      queryClient.invalidateQueries({
        queryKey: [GET_SERVICE_OPTIONS, variables.id],
      });
      toast.success("Option mise à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteServiceOption = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteServiceOptionApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_OPTIONS] });
      toast.success("Option supprimée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useBulkCreateServiceOptions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bulkCreateServiceOptionsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_OPTIONS] });
      toast.success("Options créées avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

// ============================================================================
// SERVICE CATEGORIES HOOKS
// ============================================================================

export const useGetServiceCategories = () => {
  return useQuery({
    queryKey: [GET_SERVICE_CATEGORIES],
    queryFn: getServiceCategoriesApi,
    staleTime: 1000 * 60 * 60, // 1 hour (rarely changes)
  });
};

export const useCreateServiceCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createServiceCategoryApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_CATEGORIES] });
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Catégorie créée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateServiceCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateServiceCategoryApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_CATEGORIES] });
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Catégorie mise à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteServiceCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteServiceCategoryApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SERVICE_CATEGORIES] });
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Catégorie supprimée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

// ============================================================================
// DEFAULT SERVICES HOOKS
// ============================================================================

export const useGetDefaultServices = (params?: {
  salonType?: string;
  categoryId?: string;
  group?: string;
}) => {
  return useQuery({
    queryKey: [GET_DEFAULT_SERVICES, params],
    queryFn: () => getDefaultServicesApi(params),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
};

export const useCreateDefaultService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createDefaultServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Service créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateDefaultService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateDefaultServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Service mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteDefaultService = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteDefaultServiceApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_DEFAULT_SERVICES] });
      toast.success("Service supprimé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useApplyDefaultServices = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applyDefaultServicesApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      toast.success("Services par défaut appliqués avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'application");
    },
  });
};

// ============================================================================
// REVIEWS HOOKS
// ============================================================================

export const useGetReviews = (params?: {
  salonId?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}) => {
  return useQuery({
    queryKey: [GET_REVIEWS, params],
    queryFn: () => getReviewsApi(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetReview = (id: string) => {
  return useQuery({
    queryKey: [GET_REVIEW, id],
    queryFn: () => getReviewApi(id),
    enabled: !!id,
  });
};

export const useCreateReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createReviewApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_REVIEWS] });
      toast.success("Avis créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateReviewApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_REVIEWS] });
      queryClient.invalidateQueries({ queryKey: [GET_REVIEW, variables.id] });
      toast.success("Avis mis à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteReviewApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_REVIEWS] });
      toast.success("Avis supprimé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useReportReview = () => {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      reportReviewApi(id, data),
    onSuccess: () => {
      toast.success("Avis signalé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors du signalement");
    },
  });
};

// ============================================================================
// RATINGS HOOKS
// ============================================================================

export const useCreateRating = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createRatingApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_RATINGS] });
      toast.success("Note créée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useGetSalonRatings = (salonId: string) => {
  return useQuery({
    queryKey: [GET_RATINGS, salonId],
    queryFn: () => getSalonRatingsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useGetSalonRatingStats = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_RATING_STATS, salonId],
    queryFn: () => getSalonRatingStatsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

// ============================================================================
// PHOTOS HOOKS
// ============================================================================

export const useUploadSalonPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId, file }: { salonId: string; file: File }) =>
      uploadSalonPhotoApi(salonId, file),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [GET_SALON_PHOTOS, variables.salonId],
      });
      queryClient.invalidateQueries({
        queryKey: [GET_SALON, variables.salonId],
      });
      toast.success("Photo uploadée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'upload");
    },
  });
};

export const useUploadServicePhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ serviceId, file }: { serviceId: string; file: File }) =>
      uploadServicePhotoApi(serviceId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SERVICES] });
      toast.success("Photo uploadée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'upload");
    },
  });
};

export const useGetSalonPhotos = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_PHOTOS, salonId],
    queryFn: () => getSalonPhotosApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useDeleteSalonPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSalonPhotoApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_PHOTOS] });
      toast.success("Photo supprimée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

// ============================================================================
// STATS HOOKS
// ============================================================================

export const useGetAdminStats = (params?: {
  startDate?: string;
  endDate?: string;
}) => {
  return useQuery({
    queryKey: ["admin-stats", params],
    queryFn: () => getAdminStatsApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetTopServices = (params?: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ["top-services", params],
    queryFn: () => getTopServicesApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetTopSalons = (params?: {
  startDate?: string;
  endDate?: string;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ["top-salons", params],
    queryFn: () => getTopSalonsApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetRevenueEvolution = (params?: {
  startDate?: string;
  endDate?: string;
}) => {
  return useQuery({
    queryKey: ["revenue-evolution", params],
    queryFn: () => getRevenueEvolutionApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetSalonDashboardStats = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_DASHBOARD_STATS, salonId],
    queryFn: () => getSalonDashboardStatsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 30, // 30 secondes
    refetchOnWindowFocus: true,
  });
};

export const useGetSalonMonthlyRevenue = (
  salonId: string,
  params?: { year?: number; month?: number },
) => {
  return useQuery({
    queryKey: [GET_SALON_DASHBOARD_STATS, salonId, "revenue", params],
    queryFn: () => getSalonMonthlyRevenueApi(salonId, params),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetSalonPopularServices = (salonId: string, limit = 5) => {
  return useQuery({
    queryKey: [GET_SALON_DASHBOARD_STATS, salonId, "popular-services", limit],
    queryFn: () => getSalonPopularServicesApi(salonId, limit),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: true,
  });
};

// ============================================================================
// CANCELLATIONS HOOKS
// ============================================================================

export const useCancelBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, data }: { bookingId: string; data: any }) =>
      cancelBookingApi(bookingId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_BOOKINGS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON_DASHBOARD_STATS] });
      queryClient.invalidateQueries({
        queryKey: [GET_BOOKING, variables.bookingId],
      });
      toast.success("Réservation annulée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'annulation");
    },
  });
};

export const useMarkBookingAsNoShow = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markBookingAsNoShowApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_BOOKINGS] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON_DASHBOARD_STATS] });
      toast.success("Réservation marquée comme no-show !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors du marquage");
    },
  });
};

// ============================================================================
// SALON HOLIDAYS HOOKS
// ============================================================================

export const useGetSalonHolidays = (salonId: string) => {
  return useQuery({
    queryKey: [GET_SALON_HOLIDAYS, salonId],
    queryFn: () => getSalonHolidaysApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useCreateSalonHoliday = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSalonHolidayApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_HOLIDAYS] });
      toast.success("Vacance créée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useUpdateSalonHoliday = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSalonHolidayApi,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_HOLIDAYS] });
      queryClient.invalidateQueries({
        queryKey: [GET_SALON_HOLIDAYS, variables.id],
      });
      toast.success("Vacance mise à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteSalonHoliday = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteSalonHolidayApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_HOLIDAYS] });
      toast.success("Vacance supprimée avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la suppression");
    },
  });
};

// ============================================================================
// PAYOUTS HOOKS
// ============================================================================

export const useGetBookingPayout = (bookingId: string) => {
  return useQuery({
    queryKey: [GET_PAYOUTS, "booking", bookingId],
    queryFn: () => getBookingPayoutApi(bookingId),
    enabled: !!bookingId,
  });
};

export const useProcessBookingPayout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: processBookingPayoutApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_PAYOUTS] });
      toast.success("Paiement traité avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors du traitement");
    },
  });
};

export const useGetSalonPendingPayouts = (salonId: string) => {
  return useQuery({
    queryKey: [GET_PAYOUTS, "salon", salonId, "pending"],
    queryFn: () => getSalonPendingPayoutsApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

// ============================================================================
// APP CONFIG HOOKS (versions, maintenance, support)
// ============================================================================

export const useGetAppConfig = () => {
  return useQuery({
    queryKey: ["config", "app"],
    queryFn: async () => {
      const res = await getAppConfigApi();
      return res?.data ?? res;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useGetConfigsByCategory = (category: string) => {
  return useQuery({
    queryKey: ["config", "category", category],
    queryFn: async () => {
      const res = await getConfigsByCategoryApi(category);
      return res?.data ?? res ?? [];
    },
    enabled: !!category,
    staleTime: 1000 * 60 * 2,
  });
};

export const useUpdateConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      updateConfigApi(key, value),
    onSuccess: (_, { key }) => {
      queryClient.invalidateQueries({ queryKey: ["config"] });
      toast.success(`Configuration "${key}" mise à jour`);
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useInitializeConfigs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: initializeConfigsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["config"] });
      toast.success("Configurations par défaut initialisées");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'initialisation");
    },
  });
};

export const useClearConfigCache = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearConfigCacheApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["config"] });
      toast.success("Cache des configurations vidé");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors du vidage du cache");
    },
  });
};

// ============================================================================
// PLATFORM CONFIG HOOKS
// ============================================================================

export const useGetPlatformConfig = () => {
  return useQuery({
    queryKey: [GET_PLATFORM_CONFIG],
    queryFn: getPlatformConfigApi,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useUpdatePlatformConfig = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePlatformConfigApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_PLATFORM_CONFIG] });
      toast.success("Configuration mise à jour avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour");
    },
  });
};

// ============================================================================
// STRIPE CONNECT HOOKS
// ============================================================================

export const useCreateStripeConnectAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createStripeConnectAccountApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_MY_SALON] });
      toast.success("Compte Stripe Connect créé avec succès !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la création");
    },
  });
};

export const useGetStripeConnectAccountStatus = (accountId: string) => {
  return useQuery({
    queryKey: ["stripe-connect", accountId],
    queryFn: () => getStripeConnectAccountStatusApi(accountId),
    enabled: !!accountId,
  });
};

// ============================================================================
// SALON TYPES HOOKS
// ============================================================================

export const useGetSalonTypes = () => {
  return useQuery({
    queryKey: [GET_SALON_TYPES],
    queryFn: getSalonTypesApi,
    staleTime: 1000 * 60 * 60 * 24, // 24 hours (rarely changes)
  });
};

// ============================================================================
// SHORT LINKS (ADMIN)
// ============================================================================

export const useGetAdminShortLinks = (params?: {
  limit?: number;
  offset?: number;
  type?: "all" | "salon" | "service" | "other";
  search?: string;
  enabled?: boolean;
}) => {
  const { enabled = true, ...queryParams } = params ?? {};
  return useQuery({
    queryKey: [GET_ADMIN_SHORT_LINKS, queryParams],
    queryFn: () => getAdminShortLinksApi(queryParams),
    staleTime: 1000 * 60,
    enabled,
  });
};

// ============================================================================
// PROVENANCE MARKETING (ADMIN)
// ============================================================================

export const useGetAdminAcquisitionSummary = (params: {
  from?: string;
  to?: string;
  enabled?: boolean;
}) => {
  const { enabled = true, ...queryParams } = params;
  return useQuery({
    queryKey: [GET_ADMIN_ACQUISITION_SUMMARY, queryParams],
    queryFn: () => getAdminAcquisitionSummaryApi(queryParams),
    staleTime: 1000 * 60,
    enabled,
  });
};

export const useGetAdminAcquisitionSalons = (params: {
  from?: string;
  to?: string;
  source?: string | null;
  campaign?: string | null;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}) => {
  const { enabled = true, ...queryParams } = params;
  return useQuery({
    queryKey: [GET_ADMIN_ACQUISITION_SALONS, queryParams],
    queryFn: () => getAdminAcquisitionSalonsApi(queryParams),
    staleTime: 1000 * 60,
    enabled,
  });
};

// ============================================================================
// PROSPECTS HOOKS
// ============================================================================

export const useGetProspects = (params?: {
  status?: string;
  source?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) => {
  return useQuery({
    queryKey: [GET_PROSPECTS, params],
    queryFn: () => getProspectsApi(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: true,
  });
};

export const useGetProspectById = (id: string) => {
  return useQuery({
    queryKey: [GET_PROSPECTS, id],
    queryFn: () => getProspectByIdApi(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useUpdateProspectStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProspectStatusApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_PROSPECTS] });
      toast.success("Statut du prospect mis à jour !");
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de la mise à jour du statut");
    },
  });
};

export const useGetProspectsToContact = (enabled = true) => {
  return useQuery({
    queryKey: [GET_PROSPECTS, "to-contact"],
    queryFn: () => getProspectsToContactApi({ limit: 200 }),
    enabled,
    staleTime: 1000 * 60 * 2,
  });
};

/** Import CSV des leads Meta (aperçu puis import réel). */
export const useImportMetaLeads = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: importMetaLeadsApi,
    onSuccess: (report) => {
      if (report && !report.dryRun) {
        queryClient.invalidateQueries({ queryKey: [GET_PROSPECTS] });
      }
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'import des leads Meta");
    },
  });
};

/** Ajout d'un prospect à la main, avec envoi immédiat du premier courriel. */
export const useCreateManualProspect = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createManualProspectApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [GET_PROSPECTS] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'ajout du prospect");
    },
  });
};

/** État des relances sur le serveur (activées, mode test). */
export const useGetNurtureStatus = () =>
  useQuery({
    queryKey: [GET_PROSPECTS, "nurture-status"],
    queryFn: getNurtureStatusApi,
    staleTime: 1000 * 60 * 5,
  });

/** Envoi de test d'une étape de relance prospect. */
export const useSendNurtureTest = () =>
  useMutation({
    mutationFn: sendNurtureTestApi,
    onError: (error: any) => {
      toast.error(error?.message || "Erreur lors de l'envoi de test");
    },
  });

/** Activation des salons (admin) : entonnoir, indicateurs, liste. */
export const useGetAdminOnboarding = (params: {
  days?: number;
  stage?: OnboardingStage;
  campaign?: string;
  search?: string;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}) => {
  const { enabled = true, ...queryParams } = params;
  return useQuery({
    queryKey: ["admin-onboarding", queryParams],
    queryFn: () => getAdminOnboardingApi(queryParams),
    staleTime: 1000 * 60,
    placeholderData: (previous) => previous,
    enabled,
  });
};

/** Évolution d'un salon (admin) : étapes et frise. */
export const useGetAdminSalonOnboarding = (salonId: string, enabled = true) =>
  useQuery({
    queryKey: ["admin-onboarding", "salon", salonId],
    queryFn: () => getAdminSalonOnboardingApi(salonId),
    enabled: enabled && !!salonId,
    staleTime: 1000 * 60,
  });

// ============================================================================
// CRM HOOKS (notes de suivi sur salons et clients)
// ============================================================================

export type CrmSubject = { salonId: string } | { userId: string } | { prospectId: string };

const crmSubjectKey = (subject: CrmSubject) =>
  "salonId" in subject
    ? ["salon", subject.salonId]
    : "userId" in subject
      ? ["user", subject.userId]
      : ["prospect", subject.prospectId];

const crmSubjectId = (subject: CrmSubject) =>
  "salonId" in subject ? subject.salonId : "userId" in subject ? subject.userId : subject.prospectId;

export const useGetCrmNotes = (subject: CrmSubject | null, params?: { limit?: number }) => {
  return useQuery({
    queryKey: [GET_CRM_NOTES, ...(subject ? crmSubjectKey(subject) : []), params],
    queryFn: () => getCrmNotesApi(subject as CrmSubject, params),
    enabled: !!subject && !!crmSubjectId(subject),
    staleTime: 1000 * 30,
  });
};

/** Invalide notes + fiche de la cible (crmStatus dénormalisé) + relances. */
const useInvalidateCrm = () => {
  const queryClient = useQueryClient();
  return (subject?: CrmSubject | null) => {
    queryClient.invalidateQueries({ queryKey: [GET_CRM_NOTES] });
    queryClient.invalidateQueries({ queryKey: [GET_CRM_FOLLOW_UPS] });
    if (subject && "salonId" in subject) {
      queryClient.invalidateQueries({ queryKey: [GET_SALON, subject.salonId] });
      queryClient.invalidateQueries({ queryKey: [GET_SALONS] });
    } else if (subject && "userId" in subject) {
      queryClient.invalidateQueries({ queryKey: [GET_USERS] });
    } else if (subject) {
      // Une note de contact avance `contactedAt` du prospect.
      queryClient.invalidateQueries({ queryKey: [GET_PROSPECTS] });
    }
  };
};

export const useCreateCrmNote = (subject: CrmSubject) => {
  const invalidate = useInvalidateCrm();
  return useMutation({
    mutationFn: (data: {
      type?: string;
      content: string;
      status?: string | null;
      followUpAt?: string | null;
    }) => createCrmNoteApi({ ...subject, ...data }),
    onSuccess: () => {
      invalidate(subject);
      toast.success("Note ajoutée");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || error?.message || "Erreur lors de l'ajout de la note");
    },
  });
};

export const useUpdateCrmNote = (subject: CrmSubject) => {
  const invalidate = useInvalidateCrm();
  return useMutation({
    mutationFn: updateCrmNoteApi,
    onSuccess: () => {
      invalidate(subject);
      toast.success("Note mise à jour");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || error?.message || "Erreur lors de la mise à jour");
    },
  });
};

export const useDeleteCrmNote = (subject: CrmSubject) => {
  const invalidate = useInvalidateCrm();
  return useMutation({
    mutationFn: deleteCrmNoteApi,
    onSuccess: () => {
      invalidate(subject);
      toast.success("Note supprimée");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || error?.message || "Erreur lors de la suppression");
    },
  });
};

export const useGetCrmFollowUps = (params?: { before?: string; limit?: number }) => {
  return useQuery({
    queryKey: [GET_CRM_FOLLOW_UPS, params],
    queryFn: () => getCrmFollowUpsApi(params),
    staleTime: 1000 * 60,
    refetchOnWindowFocus: true,
  });
};

// ============================================================================
// Mini-site salon
// ============================================================================

export const GET_SALON_SITE = "GET_SALON_SITE";

const salonSiteErrorMessage = (error: any) =>
  error?.response?.data?.message || error?.message || "Erreur lors de l'enregistrement";

export const useGetSalonSite = (salonId: string) =>
  useQuery({
    queryKey: [GET_SALON_SITE, salonId],
    queryFn: () => getSalonSiteApi(salonId),
    enabled: !!salonId,
    staleTime: 1000 * 60,
  });

export const useUpdateSalonSite = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId, data }: { salonId: string; data: SalonSiteInput }) =>
      updateSalonSiteApi(salonId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SITE, variables.salonId] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON, variables.salonId] });
      toast.success("Mini-site publié");
    },
    onError: (error: any) => toast.error(salonSiteErrorMessage(error)),
  });
};

export const useUploadSalonSiteLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId, file }: { salonId: string; file: File }) =>
      uploadSalonSiteLogoApi(salonId, file),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SITE, variables.salonId] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON, variables.salonId] });
      toast.success("Logo mis à jour");
    },
    onError: (error: any) => toast.error(salonSiteErrorMessage(error)),
  });
};

export const useDeleteSalonSiteLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ salonId }: { salonId: string }) => deleteSalonSiteLogoApi(salonId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [GET_SALON_SITE, variables.salonId] });
      queryClient.invalidateQueries({ queryKey: [GET_SALON, variables.salonId] });
      toast.success("Logo retiré, retour aux initiales");
    },
    onError: (error: any) => toast.error(salonSiteErrorMessage(error)),
  });
};
