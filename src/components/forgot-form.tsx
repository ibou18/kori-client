/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthField } from "@/app/components/auth/AuthField";
import { AuthShell } from "@/app/components/auth/AuthShell";
import { useForgotPassword } from "@/app/data/hooks";
import { Button } from "@/components/ui/button";
import { message } from "antd";
import { ArrowLeft, ArrowRight, Loader2, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

export function ForgotForm() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("auth");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const { mutate: forgotPassword } = useForgotPassword();
  const { data: session }: any = useSession();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await forgotPassword(email, {
      onSuccess: () => {
        setLoading(false);
        message.success(t("forgot.success", { email }));
        router.push("/auth/signin");
      },
      onError: () => {
        setLoading(false);
        message.error(t("forgot.error"));
      },
    });
  };

  useEffect(() => {
    if (session?.user.role === "ADMIN") {
      window.location.replace(`/${locale}/admin/dashboard`);
    }
  }, [session, locale]);

  return (
    <AuthShell>
      <AuthCard
        eyebrow={t("forgot.eyebrow")}
        title={t("forgot.title")}
        description={t("forgot.description")}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthField
            id="email"
            label={t("fields.email")}
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder={t("fields.emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
          <Button
            type="submit"
            size="lg"
            className="h-12 w-full rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)] transition-transform hover:-translate-y-0.5"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t("forgot.submitting")}
              </>
            ) : (
              <>
                {t("forgot.submit")}
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </form>

        <Link
          href="/auth/signin"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
        >
          <ArrowLeft className="size-4" />
          {t("forgot.backToLogin")}
        </Link>
      </AuthCard>
    </AuthShell>
  );
}
