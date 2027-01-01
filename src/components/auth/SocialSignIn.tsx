"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { getSession, signIn } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import {
  CompleteOAuthProfile,
  needsClientCompletion,
  type ProfileCompletion,
} from "./CompleteOAuthProfile";

/**
 * Connexion Google et Apple sur le site.
 *
 * Le navigateur obtient un jeton d'identité (Google Identity Services, Sign in with
 * Apple JS), puis le provider next-auth « oauth » l'envoie au serveur Kori
 * (/auth/google-login, /auth/apple-login), qui le vérifie et ouvre la session.
 *
 * Chaque bouton n'apparaît que si son identifiant est configuré :
 *   NEXT_PUBLIC_GOOGLE_CLIENT_ID   client OAuth « Application Web » du projet Google de Kori
 *   NEXT_PUBLIC_APPLE_SERVICES_ID  Services ID « Sign in with Apple » (ex. com.laguidev.kori.web)
 *   NEXT_PUBLIC_APPLE_REDIRECT_URI URL de retour déclarée sur ce Services ID
 */
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const APPLE_SERVICES_ID = process.env.NEXT_PUBLIC_APPLE_SERVICES_ID;
const APPLE_REDIRECT_URI = process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI;

// La langue du bouton Google suit `hl` (et l'option `locale` de renderButton).
const googleScript = (locale: string) => `https://accounts.google.com/gsi/client?hl=${locale}`;
const appleScript = (locale: string) =>
  `https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/${
    locale === "en" ? "en_US" : "fr_FR"
  }/appleid.auth.js`;

type Provider = "google" | "apple";

interface GoogleCredentialResponse {
  credential?: string;
}
interface AppleSignInResponse {
  authorization?: { id_token?: string };
  user?: { name?: { firstName?: string; lastName?: string } };
}
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            ux_mode?: "popup";
          }): void;
          renderButton(element: HTMLElement, options: Record<string, unknown>): void;
        };
      };
    };
    AppleID?: {
      auth: {
        init(options: {
          clientId: string;
          scope: string;
          redirectURI: string;
          usePopup: boolean;
        }): void;
        signIn(): Promise<AppleSignInResponse>;
      };
    };
  }
}

const scriptPromises = new Map<string, Promise<void>>();
function loadScript(src: string): Promise<void> {
  const existing = scriptPromises.get(src);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromises.delete(src);
      reject(new Error(`Échec du chargement de ${src}`));
    };
    document.head.appendChild(script);
  });
  scriptPromises.set(src, promise);
  return promise;
}

function subscribeSalonMode(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-salon-mode"] });
  return () => observer.disconnect();
}

/**
 * Thème sombre du salon, lu sur <html> (posé par SalonThemeProvider) : la fenêtre
 * de connexion de la barre du salon est rendue hors du fournisseur de thème.
 */
function useSalonDarkMode(): boolean {
  return useSyncExternalStore(
    subscribeSalonMode,
    () => document.documentElement.dataset.salonMode === "dark",
    () => false,
  );
}

export function hasSocialSignIn(): boolean {
  return Boolean(GOOGLE_CLIENT_ID || (APPLE_SERVICES_ID && APPLE_REDIRECT_URI));
}

interface SocialSignInProps {
  /** Contexte imposé ; sans lui, le serveur est essayé en client puis en pro. */
  userContext?: "CLIENT" | "PROFESSIONAL";
  disabled?: boolean;
  /** Appelé une fois la session ouverte (redirection, suite du parcours…). */
  onSuccess: () => void;
  /** Séparateur « ou » au-dessus des boutons. */
  divider?: boolean;
  /** Couleurs des boutons et du formulaire de profil : korí, ou celles du salon (page salon, parcours). */
  tone?: "kori" | "site";
  /** Prévient le parent quand le formulaire de profil s'affiche, pour masquer le reste. */
  onCompletionChange?: (active: boolean) => void;
}

export function SocialSignIn({
  userContext,
  disabled,
  onSuccess,
  divider = true,
  tone = "kori",
  onCompletionChange,
}: SocialSignInProps) {
  const t = useTranslations("auth.social");
  const locale = useLocale();
  const salonDark = useSalonDarkMode();
  const dark = tone === "site" && salonDark;
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState("");
  // Première connexion Google / Apple : nom ou téléphone à compléter (comme l'app).
  const [completion, setCompletion] = useState<{
    profile: ProfileCompletion;
    firstName?: string;
    lastName?: string;
  } | null>(null);

  const completeSignIn = useCallback(
    async (provider: Provider, idToken: string, name?: { firstName?: string; lastName?: string }) => {
      setError("");
      setPending(provider);
      const result = await signIn("oauth", {
        redirect: false,
        provider,
        idToken,
        firstName: name?.firstName ?? "",
        lastName: name?.lastName ?? "",
        userContext: userContext ?? "",
      });
      if (result?.error) {
        setError(result.error && result.error !== "CredentialsSignin" ? result.error : t("error"));
        setPending(null);
        return;
      }
      const session = await getSession();
      const user = session?.user as
        | { firstName?: string; lastName?: string; profileCompletion?: ProfileCompletion }
        | undefined;
      if (needsClientCompletion(user?.profileCompletion)) {
        setCompletion({
          profile: user!.profileCompletion!,
          firstName: user?.firstName,
          lastName: user?.lastName,
        });
        onCompletionChange?.(true);
        setPending(null);
        return;
      }
      onSuccess();
    },
    [onSuccess, onCompletionChange, t, userContext]
  );

  // Google : bouton officiel rendu par Google Identity Services.
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleButtonRef.current) return;
    let cancelled = false;
    loadScript(googleScript(locale))
      .then(() => {
        const container = googleButtonRef.current;
        if (cancelled || !container || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: "popup",
          callback: (response) => {
            if (response.credential) void completeSignIn("google", response.credential);
            else setError(t("error"));
          },
        });
        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          type: "standard",
          // Aussi en thème sombre : « filled_black » affiche le logo Google sans ses couleurs.
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(container.offsetWidth || 400, 400),
          locale,
        });
      })
      .catch(() => !cancelled && setError(t("unavailable")));
    return () => {
      cancelled = true;
    };
  }, [completeSignIn, locale, t]);

  const handleApple = async () => {
    if (!APPLE_SERVICES_ID || !APPLE_REDIRECT_URI) return;
    setError("");
    try {
      await loadScript(appleScript(locale));
      if (!window.AppleID) throw new Error("AppleID indisponible");
      window.AppleID.auth.init({
        clientId: APPLE_SERVICES_ID,
        scope: "name email",
        redirectURI: APPLE_REDIRECT_URI,
        usePopup: true,
      });
      const response = await window.AppleID.auth.signIn();
      const idToken = response.authorization?.id_token;
      if (!idToken) throw new Error("Jeton Apple absent");
      // Apple ne transmet le nom qu'à la toute première connexion.
      await completeSignIn("apple", idToken, response.user?.name);
    } catch (err) {
      // Fenêtre fermée par l'utilisateur : pas une erreur à afficher.
      const code = (err as { error?: string })?.error;
      if (code === "popup_closed_by_user" || code === "user_cancelled_authorize") return;
      setError(t("error"));
      setPending(null);
    }
  };

  if (completion) {
    return (
      <CompleteOAuthProfile
        completion={completion.profile}
        initialFirstName={completion.firstName}
        initialLastName={completion.lastName}
        tone={tone}
        onDone={onSuccess}
      />
    );
  }

  if (!hasSocialSignIn()) return null;
  const busy = disabled || pending !== null;

  return (
    <div className="space-y-3">
      {divider && (
        <div
          className={cn(
            "flex items-center gap-3 text-xs uppercase tracking-wide",
            tone === "site" ? "text-site-muted" : "text-gray-400",
          )}
        >
          <span className={cn("h-px flex-1", tone === "site" ? "bg-site-border" : "bg-gray-200")} />
          {t("divider")}
          <span className={cn("h-px flex-1", tone === "site" ? "bg-site-border" : "bg-gray-200")} />
        </div>
      )}

      {GOOGLE_CLIENT_ID && (
        <div
          className={busy ? "pointer-events-none opacity-60" : undefined}
          aria-busy={pending === "google"}
        >
          {/* L'iframe de Google déborde du bouton : son fond doit rester transparent.
              On annule le fond blanc des iframes (globals.css), et `color-scheme: light`
              évite celui que le navigateur ajoute à une iframe claire en page sombre. */}
          <div
            ref={googleButtonRef}
            className="flex min-h-10 w-full justify-center [&_iframe]:bg-transparent"
            style={{ colorScheme: "light" }}
          />
        </div>
      )}

      {APPLE_SERVICES_ID && APPLE_REDIRECT_URI && (
        <button
          type="button"
          onClick={handleApple}
          disabled={busy}
          className={cn(
            "flex h-10 w-full items-center justify-center gap-2 rounded-full bg-black px-4 text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60",
            // Noir sur fond sombre : un filet le détache de la page.
            dark && "border border-site-border-strong",
          )}
        >
          {pending === "apple" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <svg viewBox="0 0 384 512" className="size-4" fill="currentColor" aria-hidden="true">
              <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
            </svg>
          )}
          {t("apple")}
        </button>
      )}

      {pending === "google" && (
        <p className="flex items-center justify-center gap-2 text-sm text-gray-500">
          <Loader2 className="size-4 animate-spin" />
          {t("connecting")}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
