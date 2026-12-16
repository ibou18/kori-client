import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Paiement annulé",
  robots: noIndexRobots,
};

export default function CancelLayout({ children }: { children: React.ReactNode }) {
  return children;
}
