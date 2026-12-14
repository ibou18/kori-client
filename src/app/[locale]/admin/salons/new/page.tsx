"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { SalonForm, SalonFormValues } from "@/app/components/SalonForm";
import { useCreateSalon } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function NewSalonPage() {
  const t = useTranslations("proSalon");
  const { data: session } = useSession();
  const router = useRouter();
  const { mutate: createSalon, isPending: isSubmitting } = useCreateSalon();

  if (!session) {
    return (
      <PageWrapper title={t("salonNew.loginTitle")}>
        <p className="text-center mt-10">
          {t("shared.loginRequired")}
        </p>
      </PageWrapper>
    );
  }

  const handleSubmit = (values: SalonFormValues) => {
    createSalon(values, {
      onSuccess: (data) => {
        const salonId = data?.data?.id || data?.id;
        if (salonId) {
          router.push(`/admin/salons/${salonId}`);
        } else {
          router.push("/admin/salons");
        }
      },
    });
  };

  return (
    <PageWrapper
      title={t("salonNew.title")}
      description={t("salonNew.description")}
      actions={
        <Button variant="outline" onClick={() => router.push("/admin/salons")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t("shared.back")}
        </Button>
      }
    >
      <SalonForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
    </PageWrapper>
  );
}

