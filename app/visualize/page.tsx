import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Visualizer } from "@/components/visualizer";
import { decodeRecipe } from "@/lib/color/share";
import { templates } from "@/lib/palette-templates";
import { getPalette } from "@/lib/palettes";

export const metadata: Metadata = {
  title: "Palette visualizer",
  description: "Preview a color system on a website, dashboard and app in light and dark mode.",
  robots: { index: false, follow: true },
};

export default async function VisualizePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => { if (typeof value === "string") params.set(key, value); });
  const palette = getPalette(params.get("palette") ?? "");
  if (params.has("palette") && !palette) notFound();
  const recipe = decodeRecipe(params).recipe;
  const mode = params.get("mode");
  const roles = params.get("roles") ?? "";
  const indexes = Array.from(roles, Number);
  const assignments = recipe && /^\d{4}$/.test(roles) && indexes.every(index => index < recipe.colors.length)
    ? { primary: indexes[0], secondary: indexes[1], accent: indexes[2], neutral: indexes[3] }
    : undefined;
  return (
    <Visualizer
      key={params.toString()}
      initialTemplate={templates.find(template => template === params.get("template"))}
      initialMode={mode === "light" || mode === "dark" ? mode : undefined}
      palette={palette}
      recipe={recipe}
      assignments={palette ? undefined : assignments}
      repair={!palette && !!recipe && params.get("fix") === "1"}
    />
  );
}
