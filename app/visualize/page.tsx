import type { Metadata } from "next";
import { Visualizer } from "@/components/visualizer";
import { decodeRecipe } from "@/lib/color/share";

export const metadata: Metadata = {
  title: "Palette visualizer",
  description: "Preview a color system on responsive marketing, dashboard, and mobile settings interfaces.",
  robots: { index: false, follow: true },
};

export default async function VisualizePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => { if (typeof value === "string") params.set(key, value); });
  return <Visualizer recipe={decodeRecipe(params).recipe} preferRecipe={params.has("v")}/>;
}
