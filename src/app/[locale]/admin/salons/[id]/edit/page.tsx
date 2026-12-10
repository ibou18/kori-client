"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { SalonForm, SalonFormValues } from "@/app/components/SalonForm";
import { useGetSalon, useUpdateSalon } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";

export default function EditSalonPage() {
  const t = useTranslations("proSalon");
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();
  const salonId = params?.id as string;

  const { data: salonData, isLoading, error } = useGetSalon(salonId);
  const { mutate: updateSalon, isPending: isSubmitting } = useUpdateSalon();

  // Normaliser les données
  const salon = salonData?.data || salonData || null;

  if (!session) {
    return (
      <PageWrapper title={t("salonEdit.title")}>
        <p className="text-center mt-10">
          {t("shared.loginRequired")}
        </p>
      </PageWrapper>
    );
  }

  if (isLoading) {
    return (
      <PageWrapper title={t("salonEdit.title")}>
        <div className="space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </PageWrapper>
    );
  }

  if (error || !salon) {
    return (
      <PageWrapper title={t("salonEdit.title")}>
        <div className="text-center mt-10">
          <p className="text-red-600 mb-4">
            {error ? t("shared.loadError") : t("shared.notFound")}
          </p>
          <Button
            onClick={() => router.push("/admin/salons")}
            variant="outline"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("shared.backToList")}
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const handleSubmit = (values: SalonFormValues) => {
    updateSalon(
      {
        id: salonId,
        data: values,
      },
      {
        onSuccess: () => {
          router.push(`/admin/salons/${salonId}`);
        },
      }
    );
  };

  return (
    <PageWrapper
      title={t("salonEdit.titleNamed", { name: salon.name })}
      description={t("salonEdit.description")}
      actions={
        <Button
          variant="outline"
          onClick={() => router.push(`/admin/salons/${salonId}`)}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t("shared.back")}
        </Button>
      }
    >
      <SalonForm salon={salon} onSubmit={handleSubmit} isSubmitting={isSubmitting} />
    </PageWrapper>
  );
}

