/* eslint-disable @typescript-eslint/no-explicit-any */

import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { apiClientWithoutUserId } from "./axiosConfig";

type OAuthProvider = "google" | "apple";
type UserContext = "CLIENT" | "PROFESSIONAL";

/** Réponse de connexion du serveur (/auth/login, /auth/google-login, /auth/apple-login) → utilisateur de session. */
function toSessionUser(responseData: any) {
  if (!responseData?.user) {
    throw new Error(responseData?.message || "Erreur d'authentification");
  }

  const user = responseData.user;
  const token = responseData.token;
  const salon = responseData.salon as { id?: string; name?: string } | null | undefined;

  if (!user || !token) {
    throw new Error("Données d'authentification incomplètes");
  }

  const salonId = salon?.id != null ? String(salon.id) : undefined;

  return {
    id: user.id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    token,
    isVerified: user.isEmailVerified || false,
    phone: user.phone,
    avatar: user.avatar,
    salonId,
    salonName: salon?.name,
    // Connexion Google / Apple : profil à compléter (nom, téléphone…), avec le jeton
    // temporaire que demande POST /auth/complete-oauth-registration.
    profileCompletion: responseData.profileCompletion?.isRequired
      ? {
          missingFields: responseData.profileCompletion.missingFields ?? [],
          tempToken: responseData.profileCompletion.tempToken,
        }
      : undefined,
  };
}

/**
 * Connexion Google ou Apple : le jeton d'identité obtenu dans le navigateur est
 * vérifié par le serveur (signature, destinataire), qui renvoie la session Kori.
 *
 * Sans contexte imposé, on tente « client » puis « professionnel » : le serveur
 * refuse (ACCOUNT_CONTEXT_MISMATCH) une connexion client sur un compte pro, et la
 * page de connexion du site sert aux deux.
 */
async function oauthLogin(
  provider: OAuthProvider,
  body: { idToken: string; firstName?: string; lastName?: string },
  userContext: UserContext | undefined
) {
  const post = (context: UserContext) =>
    apiClientWithoutUserId.post(`/auth/${provider}-login`, { ...body, userContext: context });

  try {
    return toSessionUser((await post(userContext ?? "CLIENT")).data);
  } catch (error: any) {
    const mismatch = error?.response?.data?.errorCode === "ACCOUNT_CONTEXT_MISMATCH";
    if (!userContext && mismatch) {
      return toSessionUser((await post("PROFESSIONAL")).data);
    }
    throw error;
  }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 jours
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials) {
          throw new Error("No credentials provided");
        }

        try {
          const response = await apiClientWithoutUserId.post(
            "/auth/login",
            {
              email: credentials.email,
              password: credentials.password,
            },
            {
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          return toSessionUser(response.data);
        } catch (error: any) {
          console.error("❌ Error during authentication:", error);

          // Gestion spécifique des erreurs de connexion
          if (
            error.code === "ECONNREFUSED" ||
            error.message?.includes("ECONNREFUSED")
          ) {
            console.error("❌ Impossible de se connecter au serveur API");
            console.error(
              "💡 Vérifiez que le serveur backend est démarré sur http://localhost:2020"
            );
            throw new Error(
              "Impossible de se connecter au serveur. Vérifiez que le serveur backend est démarré."
            );
          }

          throw new Error(
            error.response?.data?.message ||
              error.message ||
              "Erreur de connexion"
          );
        }
      },
    }),
    CredentialsProvider({
      id: "oauth",
      name: "Google / Apple",
      credentials: {
        provider: { label: "Provider", type: "text" },
        idToken: { label: "ID token", type: "text" },
        firstName: { label: "First name", type: "text" },
        lastName: { label: "Last name", type: "text" },
        userContext: { label: "User context", type: "text" },
      },
      async authorize(credentials) {
        const provider = credentials?.provider;
        if ((provider !== "google" && provider !== "apple") || !credentials?.idToken) {
          throw new Error("Connexion Google / Apple invalide");
        }
        const userContext =
          credentials.userContext === "CLIENT" || credentials.userContext === "PROFESSIONAL"
            ? credentials.userContext
            : undefined;

        try {
          return await oauthLogin(
            provider,
            {
              idToken: credentials.idToken,
              firstName: credentials.firstName || undefined,
              lastName: credentials.lastName || undefined,
            },
            userContext
          );
        } catch (error: any) {
          console.error(`❌ Connexion ${provider} refusée:`, error?.response?.data?.errorCode || error?.message);
          throw new Error(
            error?.response?.data?.message || error?.message || "Erreur de connexion"
          );
        }
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  jwt: {
    secret: process.env.NEXTAUTH_SECRET,
  },
  callbacks: {
    async jwt({ token, user, trigger, session }: any) {
      // Profil complété après une connexion Google / Apple : useSession().update().
      // Seuls ces champs sont acceptés depuis le navigateur (jamais le rôle).
      if (trigger === "update" && session?.profileCompleted) {
        if (typeof session.token === "string" && session.token) token.token = session.token;
        if (typeof session.firstName === "string") token.firstName = session.firstName;
        if (typeof session.lastName === "string") token.lastName = session.lastName;
        if (typeof session.phone === "string") token.phone = session.phone;
        token.profileCompletion = undefined;
        return token;
      }
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.token = user.token;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.isVerified = user.isVerified;
        token.phone = user.phone;
        token.avatar = user.avatar;
        token.salonId = (user as { salonId?: string }).salonId;
        token.salonName = (user as { salonName?: string }).salonName;
        token.profileCompletion = (user as { profileCompletion?: unknown }).profileCompletion;
      }
      return token;
    },
    async session({ session, token }: any) {
      if (session?.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.token = token.token;
        session.user.firstName = token.firstName;
        session.user.lastName = token.lastName;
        session.user.isVerified = token.isVerified;
        session.user.phone = token.phone;
        session.user.avatar = token.avatar;
        (session.user as { salonId?: string }).salonId = token.salonId as
          | string
          | undefined;
        (session.user as { salonName?: string }).salonName = token.salonName as
          | string
          | undefined;
        (session.user as { profileCompletion?: unknown }).profileCompletion =
          token.profileCompletion;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
    // error: "/auth/error",
  },
  debug: process.env.NODE_ENV === "development",
};
