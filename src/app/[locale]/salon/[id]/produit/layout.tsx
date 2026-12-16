import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";

/** Fiches produit : pas encore de contenu servi au robot. On évite un doublon du salon. */
export const metadata: Metadata = { robots: noIndexRobots };

export default function ProduitLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
