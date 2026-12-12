import { thumbnailColors } from "@/components/previews/paint";
import { buildTheme } from "@/lib/color/engine";
import { connection } from "next/server";
import type { Metadata } from "next";
import { ExploreLibrary } from "@/components/explore-library";
import { curatedPalettes } from "@/lib/palettes";

export const metadata: Metadata = {
  title: "Color themes for websites, dashboards and apps",
  description: "Browse 24 original, attributed palettes for products, brands, editorial work, and data interfaces.",
  alternates: { canonical: "/explore" },
};

// Derive the thumbnail colors once on the server, outside filter updates.
const themes = curatedPalettes.map(palette => ({
  ...palette, thumbnail: thumbnailColors(palette, buildTheme(palette.recipe.colors)),
}));

export default async function ExplorePage() {
  // Render the requested filters on the first paint, including on refresh.
  await connection();
  return <main id="main-content" className="page-shell explore-page">
    <ExploreLibrary palettes={themes} />
  </main>;
}
