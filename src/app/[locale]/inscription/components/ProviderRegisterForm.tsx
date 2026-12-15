"use client";

import { useGetSalonTypes } from "@/app/data/hooks";
import {
  createProspectApi,
  getProspectPrefillApi,
  registerSalonApi,
  uploadSalonImagesApi,
} from "@/app/data/services";
import { trackMetaCustomEvent, trackMetaEvent } from "@/components/MetaPixel";
import { trackTikTokEvent } from "@/components/TikTokPixel";
import { getAttribution } from "@/utils/attribution";
import icon from "@/assets/icon.png";
import logo from "@/assets/logo-black.png";
import {
  getProviderRegisterErrorMessage,
  isAccountAlreadyExistsError,
  transformFormDataToSalonPayload,
} from "@/utils/providerRegisterValidation";
import {
  clearDraft,
  loadDraft,
  pickDraftFields,
  saveDraft,
} from "@/utils/registerDraft";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  Check,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PersonalInfoStep } from "./steps/PersonalInfoStep";
import { SalonInfoStep } from "./steps/SalonInfoStep";
import { SalonResumeStep } from "./steps/SalonResumeStep";
import { SuccessModal, type SuccessUploadState } from "./SuccessModal";
import { TestimonialsCarousel } from "./TestimonialsCarousel";

// Types pour les données du formulaire
interface FormData {
  // Étape 1: Informations personnelles
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  countryCode: string;
  selectedCountryCode?: string;
  password: string;
  acceptTerms: boolean;

  // Étape 2: Services
  services: string[];

  // Étape 3: Offre supplémentaire
  extraOffer: "yes" | "no";

  // Collecte d'acompte (opt-in ; effectif après onboarding Stripe Connect)
  collectDeposit: "yes" | "no";

  // Étape 4: Nom du salon
  salonName: string;

  // Étape 5: Description du salon
  salonDescription: string;

  // Étape 6: Horaires du salon
  salonHours: {
    id: string;
    name: string;
    enabled: boolean;
    openingTime: string;
    closingTime: string;
  }[];

  // Étape 7: Images du salon
  salonImages: File[];

  // Étape 8: Adresse du salon
  salonAddress: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
    apartment?: string;
    latitude?: number;
    longitude?: number;
    formattedAddress?: string;
  } | null;
}

const STEPS = [
  { id: "personal" },
  { id: "salon-info" },
  { id: "salon-resume" },
];

/** Paramètre commun des événements publicitaires de ce formulaire. */
const AD_CONTENT = { content_type: "prestataire_beaute" } as const;

/** Source du prospect créé à l'étape 1 (voir kori-server/docs/MARKETING_ATTRIBUTION.md). */
const PROSPECT_SOURCE = "inscription_web";

/**
 * Jeton du lien d'inscription pré-rempli (`/inscription?p=<jeton>`) envoyé dans
 * les relances prospects (kori-server docs/PROSPECTS_META.md). Gardé pour la
 * session : il relie le salon créé au prospect, même après un rafraîchissement.
 */
const PROSPECT_TOKEN_KEY = "kori_prospect_token";

const readProspectToken = (): string | null => {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("p");
    if (fromUrl) {
      sessionStorage.setItem(PROSPECT_TOKEN_KEY, fromUrl);
      return fromUrl;
    }
    return sessionStorage.getItem(PROSPECT_TOKEN_KEY);
  } catch {
    return null;
  }
};

const clearProspectToken = () => {
  try {
    sessionStorage.removeItem(PROSPECT_TOKEN_KEY);
  } catch {
    // stockage indisponible (navigation privée stricte) : rien à nettoyer
  }
};

const DAYS: FormData["salonHours"] = [
  { id: "monday", name: "Lundi", enabled: false, openingTime: "", closingTime: "" },
  { id: "tuesday", name: "Mardi", enabled: false, openingTime: "", closingTime: "" },
  { id: "wednesday", name: "Mercredi", enabled: false, openingTime: "", closingTime: "" },
  { id: "thursday", name: "Jeudi", enabled: false, openingTime: "", closingTime: "" },
  { id: "friday", name: "Vendredi", enabled: false, openingTime: "", closingTime: "" },
  { id: "saturday", name: "Samedi", enabled: false, openingTime: "", closingTime: "" },
  { id: "sunday", name: "Dimanche", enabled: false, openingTime: "", closingTime: "" },
];

export function ProviderRegisterForm() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("auth.register");
  const tErrors = useTranslations("auth.validation.providerErrors");
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStep, setSubmissionStep] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [uploadState, setUploadState] = useState<SuccessUploadState>("idle");
  const [draftRestored, setDraftRestored] = useState(false);
  const { data: salonTypesResponse, isLoading: isLoadingSalonTypes } =
    useGetSalonTypes();
  const formRef = useRef<HTMLElement>(null);
  // Le brouillon n'est sauvegardé qu'après la tentative de restauration, pour
  // ne pas écraser un brouillon existant avec le formulaire vide initial.
  const hydratedRef = useRef(false);
  // Email pour lequel un prospect a déjà été enregistré (un envoi par email).
  const prospectSavedForRef = useRef<string | null>(null);
  // Jeton du lien pré-rempli des relances, transmis à la création du salon.
  const prospectTokenRef = useRef<string | null>(null);

  // Mutation locale : les toasts sont gérés ici (fenêtre de succès, action « Se connecter »).
  const { mutate: registerSalon, isPending } = useMutation({
    mutationFn: registerSalonApi,
  });

  const salonTypes = salonTypesResponse?.data?.salonTypes || [];
  const isDevMode = process.env.NODE_ENV === "development";

  const [formData, setFormData] = useState<FormData>({
    email: isDevMode ? "test@test.com" : "",
    lastName: isDevMode ? "Test" : "",
    firstName: isDevMode ? "Test" : "",
    phone: isDevMode ? "2345678922" : "",
    countryCode: "+1",
    selectedCountryCode: "CA",
    password: isDevMode ? "Test1234!" : "",
    acceptTerms: isDevMode ? true : false,
    services: isDevMode
      ? [
          "HAIRDRESSER",
          "BARBER",
          "NAIL_SALON",
          "MAQUILLAGE",
          "CILS",
          "BODY_CARE",
        ]
      : [],
    extraOffer: "no",
    collectDeposit: "no",
    salonName: isDevMode ? "Test Salon" : "",
    salonDescription: isDevMode ? "Test Description" : "",
    salonHours: DAYS,
    salonImages: [],
    salonAddress: null,
  });

  const updateFormData = useCallback((updates: Partial<FormData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  // Reprise d'une inscription commencée (rafraîchissement, retour plus tard).
  // Le mot de passe n'est jamais stocké : on repart de l'étape 1, pré-remplie.
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setFormData((prev) => ({ ...prev, ...draft.fields, password: "" }));
      setDraftRestored(true);
    }
    hydratedRef.current = true;
  }, []);

  // Lien pré-rempli reçu dans une relance : on complète l'étape 1 (et les types
  // de salon) sans écraser ce que la personne a déjà saisi ou restauré.
  useEffect(() => {
    const token = readProspectToken();
    if (!token) return;
    prospectTokenRef.current = token;
    let cancelled = false;
    void getProspectPrefillApi(token).then((prefill) => {
      if (!prefill || cancelled) return;
      // Le prospect existe déjà : pas besoin de le renvoyer à l'étape 1.
      prospectSavedForRef.current = prefill.email.toLowerCase();
      setFormData((prev) => {
        const samePhoneCountry = (prefill.indicatif || "+1") === prev.countryCode;
        return {
          ...prev,
          email: prev.email || prefill.email,
          firstName: prev.firstName || prefill.firstName,
          lastName: prev.lastName || prefill.lastName,
          phone: prev.phone || (samePhoneCountry ? prefill.phone : ""),
          services: prev.services.length > 0 ? prev.services : prefill.services,
        };
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sauvegarde du brouillon (sans mot de passe ni photos), légèrement différée.
  useEffect(() => {
    if (!hydratedRef.current || showSuccessModal) return;
    const timer = setTimeout(
      () => saveDraft(pickDraftFields(formData), currentStep),
      400,
    );
    return () => clearTimeout(timer);
  }, [formData, currentStep, showSuccessModal]);

  // À chaque changement d'étape (1, 2...), remonter en haut du formulaire pour voir le début de l'étape
  useEffect(() => {
    if (currentStep > 0) {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [currentStep]);

  const scrollToForm = () =>
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const restartForm = () => {
    clearDraft();
    // Nouvelle personne : le lien pré-rempli précédent ne doit plus la relier.
    clearProspectToken();
    prospectTokenRef.current = null;
    prospectSavedForRef.current = null;
    setDraftRestored(false);
    setFormData((prev) => ({
      ...prev,
      email: "",
      lastName: "",
      firstName: "",
      phone: "",
      password: "",
      acceptTerms: false,
      services: [],
      extraOffer: "no",
      collectDeposit: "no",
      salonName: "",
      salonDescription: "",
      salonImages: [],
      salonAddress: null,
    }));
    setCurrentStep(0);
  };

  /**
   * Étape 1 franchie : la personne a laissé email et téléphone. On l'enregistre
   * comme prospect tout de suite, pour pouvoir la rappeler si elle n'achève pas
   * l'inscription. Jamais bloquant : une erreur réseau ne gêne pas la suite.
   */
  const saveProspect = (data: FormData) => {
    const email = data.email.trim().toLowerCase();
    if (!email || prospectSavedForRef.current === email) return;
    prospectSavedForRef.current = email;
    createProspectApi({
      email,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.countryCode + data.phone,
      indicatif: data.countryCode,
      source: PROSPECT_SOURCE,
      acquisition: getAttribution(),
      language: locale,
    }).catch((error) => {
      // Rejouable à la prochaine tentative (ex. hors ligne au premier essai).
      prospectSavedForRef.current = null;
      console.warn("⚠️ Prospect non enregistré (non bloquant):", error);
    });
  };

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      const completed = currentStep + 1; // numéro humain de l'étape franchie
      if (currentStep === 0) {
        saveProspect(formData);
        // Contact laissé : événement standard « Lead » (même sens que la landing).
        trackMetaEvent("Lead", AD_CONTENT);
        trackTikTokEvent("Lead", AD_CONTENT);
      }
      // Entonnoir : visible dans le gestionnaire d'événements Meta, par étape.
      trackMetaCustomEvent("RegistrationStepCompleted", {
        ...AD_CONTENT,
        step: completed,
      });
      setCurrentStep(currentStep + 1);
    } else {
      handleFinalSubmit();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Fonction utilitaire pour convertir File en base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(",")[1]; // Retirer le préfixe data:image/...
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  /** Envoi des photos après la création du salon ; l'état s'affiche dans la fenêtre de succès. */
  const uploadImages = async (salonId: string, files: File[]) => {
    setUploadState("uploading");
    try {
      const images = await Promise.all(
        files.map(async (file, index) => ({
          base64: await fileToBase64(file),
          fileName: file.name,
          mimeType: file.type,
          order: index,
          isMain: index === 0, // La première image est la principale
        })),
      );
      const uploadResponse = await uploadSalonImagesApi({ salonId, images });
      setUploadState(uploadResponse ? "done" : "failed");
    } catch (uploadError) {
      console.error("❌ Erreur lors de l'upload des images:", uploadError);
      // On continue quand même, l'upload des images n'est pas bloquant
      setUploadState("failed");
    }
  };

  const handleFinalSubmit = async () => {
    if (!formData.salonName?.trim()) {
      toast.error(t("submit.nameRequiredTitle"), {
        description: t("submit.nameRequiredDescription"),
        duration: 5000,
      });
      return;
    }

    setIsSubmitting(true);
    setSubmissionStep(t("submit.creating"));

    try {
      const salonPayload = {
        ...transformFormDataToSalonPayload(formData),
        // Provenance marketing (UTM) : enregistrée côté serveur, jamais bloquante.
        acquisition: getAttribution(),
        // Lien pré-rempli d'une relance : relie le salon au prospect d'origine.
        ...(prospectTokenRef.current ? { prospectToken: prospectTokenRef.current } : {}),
      };

      registerSalon(salonPayload, {
        onSuccess: (data) => {
          setIsSubmitting(false);
          clearDraft();
          clearProspectToken();
          // Salon créé : la fenêtre de succès s'affiche tout de suite (et envoie
          // la conversion publicitaire) ; les photos partent derrière.
          setShowSuccessModal(true);
          const salonId: string | undefined = data?.data?.salon?.id;
          if (formData.salonImages.length > 0 && salonId) {
            void uploadImages(salonId, formData.salonImages);
          }
        },
        onError: (error: any) => {
          console.error("❌ Erreur lors de l'inscription:", error);
          setIsSubmitting(false);

          // Extraire le message d'erreur de manière intelligente
          const errorMessage = getProviderRegisterErrorMessage(error, (key) =>
            tErrors(key),
          );

          if (isAccountAlreadyExistsError(error)) {
            // Compte déjà existant : retour à l'étape 1 pour corriger, ou connexion directe.
            setCurrentStep(0);
            toast.error(t("submit.accountExists"), {
              description: errorMessage,
              duration: 10000,
              action: {
                label: t("submit.signIn"),
                onClick: () => router.push("/auth/signin"),
              },
            });
            return;
          }

          toast.error(t("submit.error"), {
            description: errorMessage,
            duration: 6000,
          });
        },
      });
    } catch (error: any) {
      console.error("❌ Erreur:", error);
      setIsSubmitting(false);

      const errorMessage = getProviderRegisterErrorMessage(error, (key) =>
        tErrors(key),
      );
      toast.error(t("submit.unexpected"), {
        description: errorMessage,
        duration: 6000,
      });
    }
  };

  const renderCurrentStep = () => {
    switch (STEPS[currentStep].id) {
      case "personal":
        return (
          <PersonalInfoStep
            formData={formData}
            updateFormData={updateFormData}
            onNext={nextStep}
            currentStep={currentStep}
            totalSteps={STEPS.length}
          />
        );
      case "salon-info":
        return (
          <SalonInfoStep
            formData={formData}
            updateFormData={updateFormData}
            onNext={nextStep}
            onPrev={prevStep}
            salonTypes={salonTypes}
            isLoading={isLoadingSalonTypes}
            currentStep={currentStep}
            totalSteps={STEPS.length}
          />
        );
      case "salon-resume":
        return (
          <SalonResumeStep
            formData={formData}
            onFinalSubmit={handleFinalSubmit}
            isSubmitting={isSubmitting || isPending}
            submissionStep={submissionStep}
            onPrev={prevStep}
            salonTypes={salonTypes}
            currentStep={currentStep}
            totalSteps={STEPS.length}
          />
        );
      default:
        return null;
    }
  };

  const trustPoints = [
    t("trustPoints.noSubscription"),
    t("trustPoints.noCommitment"),
    t("trustPoints.noCard"),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F1E8] font-[family-name:var(--font-geist-sans)]">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-900/5 bg-[#F7F1E8]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src={logo}
              alt="korí"
              width={500}
              height={500}
              className="h-8 w-auto"
            />
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 rounded-full border border-primary/20 bg-white/70 px-3 py-1 text-xs font-semibold text-primary sm:inline-flex">
              <Sparkles className="size-3.5" />
              {t("header.freeBadge")}
            </span>
            {currentStep === 0 ? (
              <Link
                href="/auth/signin"
                className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
              >
                {t("header.hasAccount")}{" "}
                <span className="text-primary">{t("header.signIn")}</span>
              </Link>
            ) : (
              <button
                onClick={() => router.push("/")}
                className="flex size-9 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-white hover:text-gray-900"
                aria-label={t("header.quit")}
              >
                <X className="size-5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Submission Status */}
      {isSubmitting && (
        <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
            <Loader2 className="size-4 animate-spin" />
            {submissionStep}
          </div>
        </div>
      )}

      {/* Hero - première étape uniquement, compact sur mobile : le formulaire
          doit être visible dès le premier défilement pour une arrivée publicitaire. */}
      {currentStep === 0 && (
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-[#D9A441]/20 blur-3xl"
          />
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
            <motion.div
              className="max-w-3xl"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                {t("hero.badge")}
              </span>
              <h1 className="mt-4 text-balance text-3xl font-semibold tracking-tight text-gray-900 sm:mt-5 sm:text-5xl lg:text-6xl">
                {t("hero.titleStart")}{" "}
                <span className="relative inline-block">
                  {t.rich("hero.titleCommunity", {
                    brand: (chunks) => (
                      <span className="text-primary">{chunks}</span>
                    ),
                  })}
                  <motion.span
                    aria-hidden
                    className="absolute -bottom-1 left-0 h-[0.12em] w-full origin-left rounded-full bg-[#D9A441]/70"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.6, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              </h1>
              <p className="mt-4 max-w-2xl text-pretty text-base text-gray-600 sm:mt-5 sm:text-lg">
                {t("hero.intro")}
              </p>
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700">
                {trustPoints.map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="size-4 text-primary" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={scrollToForm}
                className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-base font-semibold text-white shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)] transition-transform hover:-translate-y-0.5 lg:hidden"
              >
                {t("hero.cta")}
                <ArrowDown className="size-4" />
              </button>
            </motion.div>
          </div>
        </section>
      )}

      {/* Formulaire + colonne latérale */}
      <main
        ref={formRef}
        className="mx-auto w-full max-w-6xl flex-1 scroll-mt-20 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        {draftRestored && currentStep === 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A441]/40 bg-[#D9A441]/10 px-4 py-3 text-sm text-gray-800">
            <span>
              <span className="font-semibold">{t("draft.welcomeBack")}</span>{" "}
              {t("draft.restored")}
            </span>
            <button
              type="button"
              onClick={restartForm}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 underline-offset-4 hover:underline"
            >
              <RotateCcw className="size-3.5" />
              {t("draft.restart")}
            </button>
          </div>
        )}
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-gray-900/5 bg-white p-5 shadow-[0_30px_60px_-30px_rgba(42,55,49,0.25)] sm:p-6 md:p-10"
            >
              {renderCurrentStep()}
            </motion.div>

            {/* Rappel des garanties sous le formulaire sur mobile (la colonne latérale y est masquée). */}
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs text-gray-600 lg:hidden">
              {trustPoints.map((item) => (
                <li key={item} className="inline-flex items-center gap-1">
                  <Check className="size-3.5 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
            <div className="relative overflow-hidden rounded-3xl bg-[#2A3731] p-6 text-white">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#D9A441]/25 blur-2xl"
              />
              <Image src={icon} alt="" width={40} height={40} className="size-10" />
              <p className="mt-4 text-4xl font-semibold tracking-tight">
                {t("aside.price")}
                <span className="ml-2 text-sm font-normal text-white/60">
                  {t("aside.perMonth")}
                </span>
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-white/85">
                {[
                  t("aside.features.agenda"),
                  t("aside.features.deposit"),
                  t("aside.features.sharePage"),
                  t("aside.features.team"),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#D9A441]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-gray-900/5 bg-white p-5">
              <p className="text-sm font-semibold text-gray-900">
                {t("aside.questionTitle")}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {t("aside.questionText")}
              </p>
              <Link
                href="/support"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                {t("aside.contactSupport")}
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </main>

      {/* Commentaire client */}
      {currentStep === 0 && <TestimonialsCarousel />}

      {/* Footer */}
      <footer className="mt-auto border-t border-gray-900/5 bg-white/60 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600">
            {t.rich("footer", {
              terms: (chunks) => (
                <Link
                  href="/terms/cgu-pro"
                  className="text-primary hover:underline"
                >
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link
                  href="/terms/privacy-policy"
                  className="text-primary hover:underline"
                >
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>
      </footer>

      {/* Modal de succès - Bloquée 10 secondes puis fermable. Envoie la conversion
          publicitaire (Meta / TikTok) à son affichage. */}
      {showSuccessModal && (
        <SuccessModal
          email={formData.email}
          phone={formData.countryCode + formData.phone}
          uploadState={uploadState}
          onClose={() => {
            setShowSuccessModal(false);
            router.push("/");
          }}
        />
      )}
    </div>
  );
}
