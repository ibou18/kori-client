import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";

/** Page placeholder : hors de l'index tant qu'elle n'a pas de vrai contenu. */
export const metadata: Metadata = {
  title: "À propos",
  robots: noIndexRobots,
};

export default function AboutPage() {
  return (
    <div>
      <h1>About Page</h1>
    </div>
  );
}
