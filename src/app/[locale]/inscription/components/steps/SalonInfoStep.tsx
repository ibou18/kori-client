"use client";

import { GoogleAddressAutocomplete } from "@/components/ui/GoogleAddressAutocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { validateSalonInfoStep } from "@/utils/providerRegisterValidation";
import { Camera, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ProgressIndicator } from "../ProgressIndicator";

interface FormData {
  salonName: string;
  salonDescription?: string;
  services: string[];
  extraOffer: "yes" | "no";
  collectDeposit: "yes" | "no";
  salonImages: File[];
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

interface AddressData {
  street: string;
  city: string;
  postalCode: string;
  country: string;
  apartment?: string;
  latitude?: number;
  longitude?: number;
  formattedAddress?: string;
}

interface SalonInfoStepProps {
  formData: FormData;
  updateFormData: (updates: Partial<FormData>) => void;
  onNext: () => void;
  onPrev: () => void;
  salonTypes: any[];
  isLoading: boolean;
  currentStep: number;
  totalSteps: number;
}

/** Choix oui / non compact (une ligne sur mobile au lieu de deux grandes cartes). */
function YesNoChoice({
  value,
  onChange,
  yesLabel,
  noLabel,
  name,
}: {
  value: "yes" | "no" | "";
  onChange: (value: "yes" | "no") => void;
  yesLabel: string;
  noLabel: string;
  name: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className="grid grid-cols-2 gap-3"
    >
      {(
        [
          { id: "yes", label: yesLabel },
          { id: "no", label: noLabel },
        ] as const
      ).map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              "flex min-h-14 items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-all",
              selected
                ? "border-primary bg-primary/5 text-gray-900"
                : "border-gray-200 text-gray-700 hover:border-gray-300",
            )}
          >
            <span>{option.label}</span>
            {selected && <Check className="size-4 shrink-0 text-primary" />}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Étape 2 : le salon. Obligatoires : nom, au moins une prestation, adresse.
 * Facultatif : photos (ajoutables depuis l'app). Service à domicile et acompte
 * sont pré-réglés sur « non » : deux clics de moins pour la majorité.
 */
export function SalonInfoStep({
  formData,
  updateFormData,
  onNext,
  onPrev,
  salonTypes,
  isLoading,
  currentStep,
  totalSteps,
}: SalonInfoStepProps) {
  const [attempted, setAttempted] = useState(false);

  // Aperçus des photos : une URL par fichier, libérée quand la liste change
  // (l'ancien code recréait une URL à chaque rendu, sans jamais la libérer).
  const previews = useMemo(
    () => formData.salonImages.map((file) => URL.createObjectURL(file)),
    [formData.salonImages],
  );
  useEffect(() => {
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);

  const handleServiceSelect = (serviceId: string) => {
    const isCurrentlySelected = formData.services.includes(serviceId);
    if (isCurrentlySelected) {
      updateFormData({
        services: formData.services.filter((id) => id !== serviceId),
      });
    } else {
      updateFormData({ services: [...formData.services, serviceId] });
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    updateFormData({ salonImages: [...formData.salonImages, ...files] });
    // Permet de re-sélectionner le même fichier après suppression.
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const updatedImages = formData.salonImages.filter((_, i) => i !== index);
    updateFormData({ salonImages: updatedImages });
  };

  const handleValidate = () => {
    setAttempted(true);
    const error = validateSalonInfoStep(formData);
    if (error) {
      toast.error(error);
      return;
    }
    onNext();
  };

  const missingName = attempted && !formData.salonName?.trim();
  const missingServices = attempted && formData.services.length === 0;
  const missingAddress =
    attempted &&
    (!formData.salonAddress?.street?.trim() ||
      !formData.salonAddress?.city?.trim() ||
      !formData.salonAddress?.postalCode?.trim());

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-gray-600">Chargement des services...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={totalSteps}
        stepTitle="Informations du salon"
      />

      {/* Nom du salon - requis */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            Votre salon
          </h2>
          <p className="text-gray-600">
            Comment souhaitez-vous que votre établissement soit affiché ?
          </p>
        </div>
        <div>
          <Label htmlFor="salonName">Nom du salon *</Label>
          <Input
            id="salonName"
            type="text"
            placeholder="Ex. Salon Élégance, Coiffure Marie..."
            value={formData.salonName ?? ""}
            onChange={(e) => updateFormData({ salonName: e.target.value })}
            className={cn("mt-1", missingName && "border-red-400")}
            aria-invalid={missingName}
            autoComplete="organization"
            required
          />
          {missingName && (
            <p className="mt-1 text-xs text-red-600">
              Le nom du salon est requis.
            </p>
          )}
          <p className="mt-1.5 text-xs text-gray-500">
            Indépendante sans enseigne ? Votre prénom suffit (ex. « Coiffure
            Marie »). Modifiable plus tard.
          </p>
        </div>
      </div>

      {/* Section Services */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
            Quelle prestation voulez-vous offrir ? *
          </h2>
          <p className="text-gray-600">
            Vous pouvez choisir une ou plusieurs prestations
          </p>
        </div>

        <div
          className={cn(
            "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3",
            missingServices && "rounded-xl ring-2 ring-red-300 ring-offset-4",
          )}
        >
          {salonTypes.map((service) => {
            const selected = formData.services.includes(service.id);
            return (
              <button
                key={service.id}
                onClick={() => handleServiceSelect(service.id)}
                type="button"
                aria-pressed={selected}
                className={cn(
                  "p-4 rounded-xl border-2 transition-all text-left",
                  selected
                    ? "border-primary bg-primary/5"
                    : "border-gray-200 hover:border-gray-300",
                )}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {service.name}
                    </h3>
                    {service.description && (
                      <p className="text-sm text-gray-600">
                        {service.description}
                      </p>
                    )}
                  </div>
                  {selected && (
                    <Check className="w-5 h-5 text-primary flex-shrink-0 ml-2" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        {missingServices && (
          <p className="text-xs text-red-600">
            Choisissez au moins une prestation.
          </p>
        )}
      </div>

      {/* Section Adresse */}
      <div className="space-y-4 border-t pt-6">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
            Adresse du salon *
          </h2>
          <p className="text-gray-600">
            Pour que les clientes près de chez vous vous trouvent. Vous pourrez
            n&apos;afficher que la ville si vous recevez à domicile.
          </p>
        </div>

        <GoogleAddressAutocomplete
          id="address"
          label="Adresse complète"
          placeholder="Rechercher une adresse..."
          value={
            formData.salonAddress?.formattedAddress ||
            formData.salonAddress?.street ||
            ""
          }
          onAddressSelect={(addressData: AddressData) => {
            updateFormData({
              salonAddress: {
                street: addressData.street,
                city: addressData.city,
                postalCode: addressData.postalCode,
                country: addressData.country,
                apartment:
                  addressData.apartment ||
                  formData.salonAddress?.apartment ||
                  "",
                latitude: addressData.latitude,
                longitude: addressData.longitude,
                formattedAddress: addressData.formattedAddress,
              } as FormData["salonAddress"],
            });
          }}
          required
        />
        {missingAddress && (
          <p className="text-xs text-red-600">
            Sélectionnez une adresse dans la liste pour remplir la ville et le
            code postal.
          </p>
        )}

        {formData.salonAddress?.street &&
          formData.salonAddress?.city &&
          formData.salonAddress?.postalCode && (
            <>
              <div>
                <Label htmlFor="apartment">
                  Appartement / Suite (optionnel)
                </Label>
                <Input
                  id="apartment"
                  placeholder="Apt 4B"
                  value={formData.salonAddress?.apartment || ""}
                  onChange={(e) =>
                    updateFormData({
                      salonAddress: {
                        ...formData.salonAddress!,
                        apartment: e.target.value,
                      } as FormData["salonAddress"],
                    })
                  }
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">Ville *</Label>
                  <Input
                    id="city"
                    placeholder="Montréal"
                    value={formData.salonAddress?.city || ""}
                    onChange={(e) =>
                      updateFormData({
                        salonAddress: {
                          ...formData.salonAddress!,
                          city: e.target.value,
                        } as FormData["salonAddress"],
                      })
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="postalCode">Code postal *</Label>
                  <Input
                    id="postalCode"
                    placeholder="H1A 1A1"
                    value={formData.salonAddress?.postalCode || ""}
                    onChange={(e) =>
                      updateFormData({
                        salonAddress: {
                          ...formData.salonAddress!,
                          postalCode: e.target.value,
                        } as FormData["salonAddress"],
                      })
                    }
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="country">Pays *</Label>
                <select
                  id="country"
                  value={formData.salonAddress?.country || "Canada"}
                  onChange={(e) =>
                    updateFormData({
                      salonAddress: {
                        ...formData.salonAddress!,
                        country: e.target.value,
                      } as FormData["salonAddress"],
                    })
                  }
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
                >
                  <option value="Canada">Canada</option>
                  <option value="France">France</option>
                  <option value="USA">USA</option>
                </select>
              </div>
            </>
          )}
      </div>

      {/* Options : domicile et acompte, pré-réglées sur « non » */}
      <div className="space-y-6 border-t pt-6">
        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Proposez-vous des services à domicile ?
            </h3>
          </div>
          <YesNoChoice
            name="Services à domicile"
            value={formData.extraOffer}
            onChange={(extraOffer) => updateFormData({ extraOffer })}
            yesLabel="Oui, je me déplace"
            noLabel="Non, en salon seulement"
          />
        </div>

        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Demander un acompte à la réservation ?
            </h3>
            <p className="text-sm text-gray-600">
              Réduit les absences. Activable à tout moment depuis l&apos;app.
            </p>
          </div>
          <YesNoChoice
            name="Collecte d'acompte"
            value={formData.collectDeposit}
            onChange={(collectDeposit) => updateFormData({ collectDeposit })}
            yesLabel="Oui, avec acompte"
            noLabel="Non, paiement sur place"
          />
          {formData.collectDeposit === "yes" && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
              Pour encaisser les acomptes, vous devrez finaliser la
              configuration de vos paiements (Stripe Connect) depuis votre
              espace après l&apos;inscription. En attendant, vous continuerez de
              recevoir des réservations sans collecte d&apos;acompte.
            </div>
          )}
        </div>
      </div>

      {/* Photos — facultatives */}
      <div className="space-y-4 border-t pt-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Photos de votre salon{" "}
            <span className="text-sm font-normal text-gray-500">
              (facultatif)
            </span>
          </h3>
          <p className="text-sm text-gray-600">
            Un profil avec photos reçoit plus de réservations. Vous pourrez
            aussi les ajouter depuis l&apos;application.
          </p>
        </div>

        <div>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageSelect}
            className="hidden"
            id="image-upload"
          />
          <label
            htmlFor="image-upload"
            className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-gray-300 p-5 text-center transition-colors hover:border-primary/60 hover:bg-primary/5"
          >
            <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-gray-100">
              <Camera className="size-5 text-gray-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">
              Ajouter des photos
            </span>
            <span className="mt-1 text-xs text-gray-500">
              PNG, JPG jusqu&apos;à 10 Mo
            </span>
          </label>

          {formData.salonImages.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-4">
              {previews.map((src, index) => (
                <div key={src} className="relative group">
                  <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Photo du salon ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label={`Retirer la photo ${index + 1}`}
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white transition-opacity hover:bg-black/80 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Boutons de navigation */}
      <div className="flex gap-4 pt-6 border-t">
        <Button variant="outline" onClick={onPrev} className="h-12 flex-1 rounded-full text-base">
          <ChevronLeft className="w-4 h-4 mr-2" />
          Précédent
        </Button>
        <Button
          onClick={handleValidate}
          className="h-12 flex-1 rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)]"
        >
          Continuer
          <ChevronRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
