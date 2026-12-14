# Connexion Google et Apple sur le site

La page de connexion (`/[locale]/auth/signin`) et le parcours de réservation du mini-site
(`ClientQuickAuthPanel`) proposent « Continuer avec Google » et « Continuer avec Apple ».

## Fonctionnement

1. Le navigateur obtient un **jeton d'identité** : Google Identity Services (`accounts.google.com/gsi/client`)
   ou Sign in with Apple JS (`appleid.cdn-apple.com`), en fenêtre surgissante.
2. `signIn("oauth", { provider, idToken, … })` appelle le provider next-auth `oauth`
   (`src/utils/authOptions.ts`), qui envoie le jeton au serveur : `POST /api/auth/google-login`
   ou `/api/auth/apple-login`, les mêmes endpoints que l'app mobile.
3. Le serveur vérifie le jeton (signature, expiration, destinataire), crée le compte au besoin et
   renvoie la session Kori.

Sans contexte imposé (page de connexion), le provider essaie « client » puis « professionnel » :
le serveur refuse une connexion client sur un compte pro (`ACCOUNT_CONTEXT_MISMATCH`). Le
parcours de réservation impose `CLIENT`. Un nouveau compte créé depuis la page de connexion est
un compte client ; les pros s'inscrivent par `/inscription`.

Composant : `src/components/auth/SocialSignIn.tsx`. Chaque bouton est masqué tant que ses
variables ne sont pas renseignées : le code peut partir en production avant la configuration.

## Configuration

### Google

1. Console Google Cloud, projet de Kori (numéro `1078559008349`) → API et services →
   Identifiants : créer ou reprendre un client OAuth de type **Application Web**.
2. **Origines JavaScript autorisées** : `https://www.koribeauty.com`, `https://koribeauty.com`,
   l'URL de recette et `http://localhost:3000` pour le développement.
3. Vercel (et `.env.local`) : `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com`.
4. Serveur : rien à faire si le client appartient au projet `1078559008349` ; sinon ajouter son
   identifiant à `GOOGLE_ALLOWED_CLIENT_IDS`.

### Apple

1. Apple Developer → Certificates, Identifiers & Profiles → Identifiers → **Services IDs** :
   créer `com.laguidev.kori.web` (par exemple), associé à l'App ID de l'app iOS, avec
   « Sign in with Apple » activé.
2. Dans sa configuration : **Domains** `koribeauty.com`, `www.koribeauty.com` (et le domaine de
   recette) ; **Return URLs** : l'URL déclarée dans `NEXT_PUBLIC_APPLE_REDIRECT_URI`, par exemple
   `https://www.koribeauty.com/fr/auth/signin`. Apple n'accepte pas `localhost` : tester sur la
   recette.
3. Vercel : `NEXT_PUBLIC_APPLE_SERVICES_ID=com.laguidev.kori.web` et
   `NEXT_PUBLIC_APPLE_REDIRECT_URI=<return URL>`.
4. Serveur (Railway) : `APPLE_WEB_SERVICES_ID=com.laguidev.kori.web`, sinon le jeton est refusé
   (destinataire inconnu).

Apple ne transmet le nom de la personne qu'à sa **première** connexion : il est envoyé au serveur
à ce moment-là.
