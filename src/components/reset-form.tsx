/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AuthCard } from "@/app/components/auth/AuthCard";
import { AuthField, PasswordField } from "@/app/components/auth/AuthField";
import { AuthShell } from "@/app/components/auth/AuthShell";
import { useResetPassword } from "@/app/data/hooks";
import { IUser } from "@/app/interface";
import useUserStore from "@/app/store/useUserStore";
import { Button } from "@/components/ui/button";
import { message } from "antd";
import { AlertCircle, ArrowRight, Loader2, Mail } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { signOut, useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

export default function ResetForm({
  user,
  token,
}: {
  user: IUser;
  token?: string;
}) {
  const clearUser = useUserStore((state) => state.clearUser);

  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("auth");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { mutate: resetPassword } = useResetPassword();
  const { data: session } = useSession();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Utiliser le token passé en prop ou celui de l'utilisateur
    const resetToken = token || user.token;

    if (!resetToken) {
      setError(t("reset.missingToken"));
      return;
    }

    setLoading(true);

    await resetPassword(
      {
        token: resetToken,
        password: password,
      },
      {
        onSuccess: async () => {
          setLoading(false);
          const cookies = document.cookie.split(";");
          cookies.forEach((cookie) => {
            document.cookie = cookie
              .replace(/^ +/, "")
              .replace(/=.*/, `=;expires=${new Date().toUTCString()};path=/`);
          });

          // Vider le localStorage
          localStorage.clear();

          // Vider le state global
          clearUser();

          // Se déconnecter avec next-auth
          await signOut({
            callbackUrl: `/${locale}`,
            redirect: true,
          });
          message.success(t("reset.success"));
          router.push("/auth/signin");
        },
        onError: () => {
          setLoading(false);
          setError(t("reset.error"));
        },
      }
    );
  };

  useEffect(() => {
    if (session) {
      window.location.replace(`/${locale}/admin/dashboard`);
    }
  }, [session, locale]);

  const displayName = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .join(" ");

  return (
    <AuthShell>
      <AuthCard
        eyebrow={t("reset.eyebrow")}
        title={
          displayName
            ? t("reset.greeting", { name: displayName })
            : t("reset.title")
        }
        description={t("reset.description")}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <AuthField
            id="email"
            label={t("fields.email")}
            icon={Mail}
            type="email"
            value={user?.email ?? ""}
            disabled
            readOnly
          />
          <PasswordField
            id="password"
            label={t("reset.passwordLabel")}
            autoComplete="new-password"
            placeholder={t("reset.passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full rounded-full text-base shadow-[0_12px_30px_-10px_rgba(83,116,93,0.7)] transition-transform hover:-translate-y-0.5"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t("reset.submitting")}
              </>
            ) : (
              <>
                {t("reset.submit")}
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          {t("reset.noAccount")}{" "}
          <Link
            href="/inscription"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("reset.createSalon")}
          </Link>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
