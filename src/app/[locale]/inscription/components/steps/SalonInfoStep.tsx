"use client";

import { GoogleAddressAutocomplete } from "@/components/ui/GoogleAddressAutocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { validateSalonInfoStep } from "@/utils/providerRegisterValidation";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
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

/** Champ principal (nom, adresse) : un cran plus grand que les champs secondaires. */
const MAIN_FIELD =
  "h-12 rounded-xl border-gray-300 bg-white text-base font-medium text-gray-900 shadow-none placeholder:font-normal placeholder:text-gray-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 md:text-base";

/** Champ secondaire (ville, code postal…) : même famille, un cran en dessous. */
const SUB_FIELD =
  "mt-1 h-11 rounded-lg border-gray-200 bg-white text-base shadow-none placeholder:text-gray-400 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 md:text-base";

/**
 * Bloc de question : carte blanche sobre avec titre et aide, sans icône ni
 * pastille. Un bloc en erreur passe en rouge.
 */
function Section({
  title,
  hint,
  optional,
  error,
  children,
}: {
  title: string;
  hint?: string;
  optional?: boolean;
  error?: string | false;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border bg-white p-4 transition-colors sm:p-5",
        error ? "border-red-300" : "border-gray-200",
      )}
    >
      <header className="mb-3">
        <h3 className="flex flex-wrap items-center gap-x-2 text-base font-semibold leading-tight text-gray-900 sm:text-lg">
          {title}
          {optional && (
            <span className="text-sm font-normal text-gray-500">
              (facultatif)
            </span>
          )}
        </h3>
        {hint && <p className="mt-0.5 text-sm text-gray-600">{hint}</p>}
      </header>
      {children}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </section>
  );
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
    <div role="radiogroup" aria-label={name} className="grid grid-cols-2 gap-2.5">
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
              "flex min-h-11 items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm font-medium transition-all",
              selected
                ? "border-primary bg-primary/5 text-gray-900"
                : "border-gray-200 text-gray-700 hover:border-gray-300",
            )}
          >
            <span>{option.label}</span>
            <span
              className={cn(
                "size-4 shrink-0 rounded-full border-2",
                selected
                  ? "border-primary bg-primary shadow-[inset_0_0_0_3px_white]"
                  : "border-gray-300",
              )}
              aria-hidden
            />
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
 *
 * Chaque question est une carte blanche sobre, sans icône ; le nom et l'adresse,
 * les deux saisies de l'étape, ont un champ un cran plus grand que les autres.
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
  const [editingAddress, setEditingAddress] = useState(false);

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

  const address = formData.salonAddress;
  const nameDone = !!formData.salonName?.trim();
  const servicesDone = formData.services.length > 0;
  const addressDone =
    !!address?.street?.trim() &&
    !!address?.city?.trim() &&
    !!address?.postalCode?.trim();
  // Adresse choisie dans la liste mais incomplète (ex. une ville seule) :
  // on montre les champs pour compléter plutôt que de bloquer sans explication.
  const addressPartial = !!address && !addressDone;

  const handleValidate = () => {
    setAttempted(true);
    const error = validateSalonInfoStep(formData);
    if (error) {
      toast.error(error);
      const firstMissing = !nameDone
        ? "section-name"
        : !servicesDone
          ? "section-services"
          : !addressDone
            ? "section-address"
            : null;
      if (firstMissing) {
        document
          .getElementById(firstMissing)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    onNext();
  };

  const updateAddress = (updates: Partial<AddressData>) =>
    updateFormData({
      salonAddress: { ...address!, ...updates } as FormData["salonAddress"],
    });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-gray-600">Chargement des services...</p>
      </div>
    );
  }

  const showAddressSummary = addressDone && !editingAddress;

  return (
    <div className="space-y-4">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={totalSteps}
        stepTitle="Informations du salon"
      />

      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900 md:text-3xl">
          Parlez-nous de votre salon.
        </h2>
        <p className="mt-1 text-gray-600">
          Trois informations suffisent pour créer votre page. Tout reste
          modifiable ensuite.
        </p>
      </div>

      {/* 1 — Nom du salon */}
      <div id="section-name">
        <Section
          title="Nom de votre salon"
          hint="C'est le nom que vos clientes verront."
          error={attempted && !nameDone && "Indiquez le nom de votre salon."}
        >
          <Label htmlFor="salonName" className="sr-only">
            Nom du salon
          </Label>
          <Input
              id="salonName"
              type="text"
              placeholder="Ex. Coiffure Marie"
              value={formData.salonName ?? ""}
              onChange={(e) => updateFormData({ salonName: e.target.value })}
              className={cn(
                MAIN_FIELD,
                attempted && !nameDone && "border-red-400",
              )}
              aria-invalid={attempted && !nameDone}
              autoComplete="organization"
              autoCapitalize="words"
              enterKeyHint="next"
              required
            />
          <p className="mt-1.5 text-xs text-gray-500">
            Indépendante sans enseigne ? Votre prénom suffit.
          </p>
        </Section>
      </div>

      {/* 2 — Prestations */}
      <div id="section-services">
        <Section
          title="Vos prestations"
          hint="Choisissez une ou plusieurs catégories."
          error={
            attempted && !servicesDone && "Choisissez au moins une prestation."
          }
        >
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {salonTypes.map((service) => {
              const selected = formData.services.includes(service.id);
              return (
                <button
                  key={service.id}
                  onClick={() => handleServiceSelect(service.id)}
                  type="button"
                  aria-pressed={selected}
                  className={cn(
                    "relative rounded-xl border bg-white p-3 text-left transition-all",
                    selected
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-gray-200 hover:border-gray-300",
                  )}
                >
                  {/* Seule marque conservée : la coche d'une prestation choisie,
                      comme dans l'ancienne version. */}
                  {selected && (
                    <Check
                      className="absolute right-2.5 top-3 size-4 text-primary"
                      strokeWidth={3}
                      aria-hidden
                    />
                  )}
                  <span className="block pr-5 text-[15px] font-semibold leading-snug text-gray-900">
                    {service.name}
                  </span>
                  {service.description && (
                    <span className="mt-0.5 hidden text-sm leading-snug text-gray-600 sm:block">
                      {service.description}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Section>
      </div>

      {/* 3 — Adresse */}
      <div id="section-address">
        <Section
          title="Adresse du salon"
          hint="Pour apparaître auprès des clientes près de chez vous."
          error={
            attempted &&
            !addressDone &&
            (addressPartial
              ? "Complétez la rue, la ville et le code postal."
              : "Choisissez votre adresse dans la liste proposée.")
          }
        >
          {showAddressSummary ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-gray-300 bg-white px-3.5 py-2.5">
              <div className="min-w-[60%] flex-1">
                <p className="text-base font-semibold text-gray-900">
                  {address!.street}
                  {address!.apartment ? `, ${address!.apartment}` : ""}
                </p>
                <p className="text-sm text-gray-600">
                  {address!.city}, {address!.postalCode} · {address!.country}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAddress(true)}
                className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Modifier
              </button>
            </div>
          ) : (
            <GoogleAddressAutocomplete
              id="address"
              label=""
              variant="prominent"
              placeholder="Tapez votre adresse…"
              value={address?.formattedAddress || address?.street || ""}
              onAddressSelect={(addressData: AddressData) => {
                updateFormData({
                  salonAddress: {
                    street: addressData.street,
                    city: addressData.city,
                    postalCode: addressData.postalCode,
                    country: addressData.country,
                    apartment: addressData.apartment || address?.apartment || "",
                    latitude: addressData.latitude,
                    longitude: addressData.longitude,
                    formattedAddress: addressData.formattedAddress,
                  } as FormData["salonAddress"],
                });
                setEditingAddress(false);
              }}
              required
            />
          )}

          {!address && (
            <p className="mt-2 text-xs text-gray-500">
              Commencez à taper puis choisissez dans la liste : la ville et le
              code postal se remplissent tout seuls.
            </p>
          )}

          {/* Appartement toujours proposé une fois l'adresse connue ; le détail
              (rue, ville, code postal, pays) seulement s'il faut corriger. */}
          {address && (
            <div className="mt-3 space-y-3">
              {(addressPartial || editingAddress) && (
                <>
                  <div>
                    <Label htmlFor="street" className="text-sm font-medium text-gray-800">
                      Numéro et rue *
                    </Label>
                    <Input
                      id="street"
                      placeholder="123 rue Saint-Denis"
                      value={address.street || ""}
                      onChange={(e) => updateAddress({ street: e.target.value })}
                      className={SUB_FIELD}
                      autoComplete="address-line1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="city" className="text-sm font-medium text-gray-800">
                        Ville *
                      </Label>
                      <Input
                        id="city"
                        placeholder="Montréal"
                        value={address.city || ""}
                        onChange={(e) => updateAddress({ city: e.target.value })}
                        className={SUB_FIELD}
                        autoComplete="address-level2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="postalCode" className="text-sm font-medium text-gray-800">
                        Code postal *
                      </Label>
                      <Input
                        id="postalCode"
                        placeholder="H1A 1A1"
                        value={address.postalCode || ""}
                        onChange={(e) =>
                          updateAddress({ postalCode: e.target.value })
                        }
                        className={SUB_FIELD}
                        autoComplete="postal-code"
                        autoCapitalize="characters"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="country" className="text-sm font-medium text-gray-800">
                      Pays *
                    </Label>
                    <select
                      id="country"
                      value={address.country || "Canada"}
                      onChange={(e) => updateAddress({ country: e.target.value })}
                      className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-base focus:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
                    >
                      {/* Pays renvoyé par Google hors liste : conservé tel quel. */}
                      {!["Canada", "France", "USA"].includes(
                        address.country || "Canada",
                      ) && <option value={address.country}>{address.country}</option>}
                      <option value="Canada">Canada</option>
                      <option value="France">France</option>
                      <option value="USA">USA</option>
                    </select>
                  </div>
                </>
              )}
              <div>
                <Label htmlFor="apartment" className="text-sm font-medium text-gray-800">
                  Appartement, suite, local{" "}
                  <span className="font-normal text-gray-500">(facultatif)</span>
                </Label>
                <Input
                  id="apartment"
                  placeholder="Ex. Local 4B"
                  value={address.apartment || ""}
                  onChange={(e) => updateAddress({ apartment: e.target.value })}
                  className={SUB_FIELD}
                  autoComplete="address-line2"
                />
              </div>
              {editingAddress && addressDone && (
                <button
                  type="button"
                  onClick={() => setEditingAddress(false)}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Valider cette adresse
                </button>
              )}
            </div>
          )}
        </Section>
      </div>

      {/* 4 — Options, pré-réglées sur « non » */}
      <Section
        title="Vos options"
        hint="Déjà réglées pour vous. Changez-les si besoin."
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-900">
              Proposez-vous des services à domicile ?
            </p>
            <YesNoChoice
              name="Services à domicile"
              value={formData.extraOffer}
              onChange={(extraOffer) => updateFormData({ extraOffer })}
              yesLabel="Oui, je me déplace"
              noLabel="Non, en salon"
            />
          </div>

          <div className="space-y-2">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Demander un acompte à la réservation ?
              </p>
              <p className="text-xs text-gray-600">
                Réduit les absences. Activable à tout moment depuis l&apos;app.
              </p>
            </div>
            <YesNoChoice
              name="Collecte d'acompte"
              value={formData.collectDeposit}
              onChange={(collectDeposit) => updateFormData({ collectDeposit })}
              yesLabel="Oui, je collecte"
              noLabel="Non, sans acompte"
            />
            {formData.collectDeposit === "yes" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Pour encaisser les acomptes, vous devrez finaliser la
                configuration de vos paiements (Stripe Connect) depuis votre
                espace après l&apos;inscription. En attendant, vous continuerez
                de recevoir des réservations sans collecte d&apos;acompte.
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* 5 — Photos, facultatives */}
      <Section
        title="Photos de votre salon"
        hint="Un profil avec photos reçoit plus de réservations. Vous pourrez aussi les ajouter depuis l'application."
        optional
      >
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
          className="flex cursor-pointer items-center rounded-xl border border-dashed border-gray-300 bg-white px-3.5 py-3 transition-colors hover:border-primary/60 hover:bg-primary/5"
        >
          <span>
            <span className="block text-sm font-semibold text-gray-900">
              Ajouter des photos
            </span>
            <span className="block text-xs text-gray-500">
              PNG ou JPG, jusqu&apos;à 10 Mo
            </span>
          </span>
        </label>

        {formData.salonImages.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2.5 md:grid-cols-4">
            {previews.map((src, index) => (
              <div key={src} className="relative group">
                <div className="aspect-square rounded-xl overflow-hidden bg-gray-100 relative">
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
      </Section>

      {/* Boutons de navigation */}
      <div className="flex gap-3 pt-1">
        <Button
          variant="outline"
          onClick={onPrev}
          className="h-12 rounded-full px-5 text-base"
          aria-label="Étape précédente"
        >
          <ChevronLeft className="size-4" />
          <span className="hidden sm:inline">Précédent</span>
        </Button>
        <Button
          onClick={handleValidate}
          className="h-12 flex-1 rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)]"
        >
          Continuer
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
