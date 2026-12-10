import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Équivalents de next/link et next/navigation qui gardent la langue courante :
 * `<Link href="/salon/1">` mène à /fr/salon/1 ou /en/salon/1.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
