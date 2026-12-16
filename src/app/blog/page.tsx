import { noIndexRobots } from "@/config/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog",
  robots: noIndexRobots,
};

export default async function BlogPage() {
  return (
    <div>
      <h1>Blog</h1>
    </div>
  );
}
