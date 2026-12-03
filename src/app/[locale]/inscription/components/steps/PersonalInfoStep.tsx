"use client";

import { AuthField, PasswordField } from "@/app/components/auth/AuthField";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormattedPhoneInput,
  usePhoneValidation,
} from "@/components/ui/FormattedPhoneInput";
import {
  PASSWORD_MIN_LENGTH,
  validateProviderPersonalInfoFields,
  type ProviderPersonalInfoErrors,
} from "@/utils/providerRegisterValidation";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ProgressIndicator } from "../ProgressIndicator";

interface FormData {
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  countryCode: string;
  selectedCountryCode?: string;
  password: string;
  acceptTerms: boolean;
}

interface PersonalInfoStepProps {
  formData: FormData;
  updateFormData: (updates: Partial<FormData>) => void;
  onNext: () => void;
  currentStep: number;
  totalSteps: number;
}

/**
 * Étape 1 : compte (email, nom, téléphone, mot de passe, conditions).
 *
 * Pensée pour une personne arrivée d'une publicité sur mobile : six champs, pas
 * de confirmation du mot de passe (bascule « afficher »), erreurs affichées
 * sous le champ concerné et seulement après une tentative, bouton toujours
 * cliquable (il explique ce qui manque au lieu d'être grisé sans raison).
 */
export function PersonalInfoStep({
  formData,
  updateFormData,
  onNext,
  currentStep,
  totalSteps,
}: PersonalInfoStepProps) {
  const [errors, setErrors] = useState<ProviderPersonalInfoErrors>({});
  const [attempted, setAttempted] = useState(false);
  const { isValid: isPhoneValid, errorMessage: phoneError } =
    usePhoneValidation(formData.phone, formData.countryCode);

  /** Un champ corrigé perd son erreur tout de suite, sans attendre « Continuer ». */
  const update = (updates: Partial<FormData>) => {
    updateFormData(updates);
    if (!attempted) return;
    const next = { ...errors };
    for (const key of Object.keys(updates) as (keyof FormData)[]) {
      if (key in next) delete next[key as keyof ProviderPersonalInfoErrors];
    }
    setErrors(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    const nextErrors = validateProviderPersonalInfoFields(formData);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      // Amener le premier champ en erreur à l'écran (le formulaire est long sur mobile).
      const firstField = Object.keys(nextErrors)[0];
      document
        .getElementById(firstField === "acceptTerms" ? "terms" : firstField)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onNext();
  };

  const livePhoneError =
    errors.phone ??
    (formData.phone.trim() && !isPhoneValid ? phoneError || undefined : undefined);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={totalSteps}
        stepTitle="Informations personnelles"
      />
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900 md:text-3xl">
          Créons votre compte.
        </h2>
        <p className="mt-1 text-gray-600">
          Ces informations servent à vous connecter et à vous joindre. Rien
          n&apos;est public.
        </p>
      </div>

      <div className="space-y-5">
        <AuthField
          id="email"
          label="Email *"
          icon={Mail}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="votre@email.com"
          value={formData.email}
          onChange={(e) => update({ email: e.target.value })}
          error={errors.email}
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <AuthField
            id="firstName"
            label="Prénom *"
            icon={User}
            autoComplete="given-name"
            placeholder="Votre prénom"
            value={formData.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
            error={errors.firstName}
          />
          <AuthField
            id="lastName"
            label="Nom *"
            autoComplete="family-name"
            placeholder="Votre nom"
            value={formData.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
            error={errors.lastName}
          />
        </div>

        <FormattedPhoneInput
          value={formData.phone}
          countryCode={formData.countryCode}
          selectedCountryCode={formData.selectedCountryCode || "CA"}
          onPhoneChange={(phone: string) => update({ phone })}
          onCountryCodeChange={(dialCode: string, isoCode: string) =>
            update({
              countryCode: dialCode,
              selectedCountryCode: isoCode,
            })
          }
          error={livePhoneError}
          label="Téléphone *"
          id="phone"
          dialCodeOnly
          className="space-y-1.5"
          labelClassName="text-sm font-medium text-gray-800"
          selectClassName="h-12 min-w-[6.5rem] rounded-xl border border-gray-200 bg-white pl-3 text-base focus:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-gray-100"
          inputClassName="h-12 rounded-xl border-gray-200 bg-white text-base shadow-none placeholder:text-gray-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
        />

        <div>
          <PasswordField
            id="password"
            label="Mot de passe *"
            icon={Lock}
            autoComplete="new-password"
            placeholder={`Minimum ${PASSWORD_MIN_LENGTH} caractères`}
            value={formData.password}
            onChange={(e) => update({ password: e.target.value })}
            error={errors.password}
          />
          {!errors.password && (
            <p className="mt-1.5 text-xs text-gray-500">
              Utilisez l&apos;icône à droite pour vérifier votre saisie.
            </p>
          )}
        </div>

        <div
          id="terms"
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            errors.acceptTerms
              ? "border-red-300 bg-red-50/60"
              : "border-gray-100 bg-gray-50/60"
          }`}
        >
          <Checkbox
            checked={formData.acceptTerms}
            onChange={(checked: boolean) => update({ acceptTerms: checked })}
            aria-label="Accepter les conditions"
            aria-invalid={!!errors.acceptTerms}
          />
          <div className="space-y-1">
            <label
              className="cursor-pointer text-sm leading-relaxed text-gray-600"
              onClick={() => update({ acceptTerms: !formData.acceptTerms })}
            >
              J&apos;accepte la{" "}
              <Link
                href="/terms/privacy-policy"
                className="text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                politique de confidentialité
              </Link>
              , les{" "}
              <Link
                href="/terms/cgv"
                className="text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                conditions générales
              </Link>{" "}
              et les{" "}
              <Link
                href="/terms/cgu-pro"
                className="text-primary hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                conditions de service
              </Link>
              .
            </label>
            {errors.acceptTerms && (
              <p className="text-xs text-red-600">{errors.acceptTerms}</p>
            )}
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          className="h-12 w-full rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)] transition-transform hover:-translate-y-0.5"
        >
          Continuer
          <ArrowRight className="size-4" />
        </Button>
        <p className="text-center text-xs text-gray-500">
          Étape suivante : votre salon (nom, prestations, adresse). Moins
          d&apos;une minute.
        </p>
      </div>
    </form>
  );
}
