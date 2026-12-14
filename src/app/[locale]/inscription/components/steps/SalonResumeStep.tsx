"use client";

import { Button } from "@/components/ui/button";
import { Check, ChevronLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { ProgressIndicator } from "../ProgressIndicator";

interface FormData {
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  countryCode: string;
  services: string[];
  salonName: string;
  salonDescription: string;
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
  extraOffer: "yes" | "no";
  salonImages: File[];
}

interface SalonResumeStepProps {
  formData: FormData;
  onFinalSubmit: () => void;
  isSubmitting: boolean;
  submissionStep: string;
  onPrev: () => void;
  salonTypes: any[];
  currentStep: number;
  totalSteps: number;
}

export function SalonResumeStep({
  formData,
  onFinalSubmit,
  isSubmitting,
  submissionStep,
  onPrev,
  salonTypes,
  currentStep,
  totalSteps,
}: SalonResumeStepProps) {
  const t = useTranslations("auth.register");
  return (
    <div className="space-y-6">
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={totalSteps}
        stepTitle={t("steps.resume")}
      />
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
          {t("resume.title")}
        </h2>
        <p className="text-gray-600">{t("resume.subtitle")}</p>
      </div>

      <div className="space-y-6 divide-y divide-gray-200">
        <div className="pt-4">
          <h3 className="font-semibold text-gray-900 mb-3">
            {t("steps.personal")}
          </h3>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-gray-600">{t("resume.email")}</span>{" "}
              {formData.email}
            </p>
            <p>
              <span className="text-gray-600">{t("resume.lastName")}</span>{" "}
              {formData.lastName}
            </p>
            <p>
              <span className="text-gray-600">{t("resume.firstName")}</span>{" "}
              {formData.firstName}
            </p>
            <p>
              <span className="text-gray-600">{t("resume.phone")}</span>{" "}
              {formData.countryCode} {formData.phone}
            </p>
          </div>
        </div>

        <div className="pt-4">
          <h3 className="font-semibold text-gray-900 mb-3">
            {t("resume.servicesTitle")}
          </h3>
          <div className="flex flex-wrap gap-2">
            {formData.services.map((serviceId) => {
              const service = salonTypes.find((s: any) => s.id === serviceId);
              return (
                <span
                  key={serviceId}
                  className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm"
                >
                  {service?.name || serviceId}
                </span>
              );
            })}
          </div>
        </div>

        <div className="pt-4">
          <h3 className="font-semibold text-gray-900 mb-3">
            {t("resume.salonTitle")}
          </h3>
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-gray-600">{t("resume.salonName")}</span>{" "}
              {formData.salonName}
            </p>
            {formData.salonDescription && (
              <p>
                <span className="text-gray-600">
                  {t("resume.description")}
                </span>{" "}
                {formData.salonDescription}
              </p>
            )}
            {formData.salonAddress && (
              <p>
                <span className="text-gray-600">{t("resume.address")}</span>{" "}
                {formData.salonAddress.street}, {formData.salonAddress.city},{" "}
                {formData.salonAddress.postalCode}
              </p>
            )}
            <p>
              <span className="text-gray-600">
                {t("resume.homeService")}
              </span>{" "}
              {formData.extraOffer === "yes" ? t("resume.yes") : t("resume.no")}
            </p>
          </div>
        </div>

        {formData.salonImages.length > 0 && (
          <div className="pt-4">
            <h3 className="font-semibold text-gray-900 mb-3">
              {t("resume.photos", { count: formData.salonImages.length })}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-3">
              {formData.salonImages.map((image, index) => (
                <div
                  key={index}
                  className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(image)}
                    alt={t("resume.photoAlt", { index: index + 1 })}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-4 pt-4">
        <Button
          variant="outline"
          onClick={onPrev}
          className="h-12 flex-1 rounded-full text-base"
          disabled={isSubmitting}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          {t("resume.previous")}
        </Button>
        <Button
          onClick={onFinalSubmit}
          className="h-12 flex-1 rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)]"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              {submissionStep || t("resume.creating")}
            </>
          ) : (
            <>
              {t("resume.submit")}
              <Check className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
