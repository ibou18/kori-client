/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useGetUsersbyToken } from "@/app/data/hooks";
import ResetForm from "@/components/reset-form";
import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthShell } from "@/app/components/auth/AuthShell";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

export default function ResetPassword() {
  const t = useTranslations("auth.reset.invalidLink");
  const searchParams = useSearchParams();
  const token: any = searchParams.get("token");

  const { data: userByToken }: any = useGetUsersbyToken(token);

  if (!token) {
    return (
      <AuthShell>
        <AuthCard
          eyebrow={t("eyebrow")}
          title={t("title")}
          description={t("description")}
        >
          <Link
            href="/auth/forgot-password"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("cta")}
          </Link>
        </AuthCard>
      </AuthShell>
    );
  }

  return <ResetForm user={userByToken} token={token} />;
}
