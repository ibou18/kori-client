/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { useState } from "react";
import axios from "axios";
import { Link } from "@/i18n/navigation";
import { signIn } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";

export default function SignUpForm() {
  const locale = useLocale();
  const t = useTranslations("auth");
  const [email, setEmail] = useState("testddd@test.com");
  const [password, setPassword] = useState("Test1234");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await axios.post("/api/signup", {
        email,
        password,
      });

      if (response.status === 201) {
        // Logger le user créé
        console.log("Utilisateur créé:", response.data.user);

        // Connexion automatique de l'utilisateur
        const result = await signIn("credentials", {
          redirect: false,
          email,
          password,
        });

        if (result?.error) {
          setError(result.error);
          setSuccess("");
        } else {
          // Redirection après une connexion réussie
          window.location.href = `/${locale}/admin/dashboard`;
          setSuccess(t("signUp.success"));
          setError("");
          setEmail("");
          setPassword("");
        }
      } else {
        setError(t("signUp.failed"));
        setSuccess("");
      }
    } catch (error: any) {
      setError(
        error.response?.data?.error ||
          t("signUp.failedRetry")
      );
      setSuccess("");
    }
  };

  return (
    <div className="max-w-md mx-auto p-4 bg-white rounded-md shadow-md">
      <h2 className="text-xl font-bold mb-4">{t("signUp.title")}</h2>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700">{t("fields.email")}</label>
          <input
            type="email"
            className="w-full p-2 border border-gray-300 rounded-md text-slate-900"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700">
            {t("fields.password")}
          </label>
          <input
            type="password"
            className="w-full p-2 border border-gray-300 rounded-md text-slate-900"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="text-red-500">{error}</p>}
        {success && <p className="text-green-500">{success}</p>}
        <button
          type="submit"
          className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
        >
          {t("signUp.submit")}
        </button>
      </form>
      <Link
        href="/auth/signin"
        className="text-blue-500 hover:underline mt-4 block"
      >
        {t("signUp.hasAccount")}
      </Link>
    </div>
  );
}
