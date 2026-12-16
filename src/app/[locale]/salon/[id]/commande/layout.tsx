import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";

export const metadata: Metadata = { robots: noIndexRobots };

export default function CommandeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
