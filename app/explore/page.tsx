import type { Metadata } from "next";
import { ExploreLibrary } from "@/components/explore-library";
import { curatedPalettes } from "@/lib/palettes";

export const metadata: Metadata = {
  title: "Explore original color palettes",
  description: "Browse 24 original, attributed palettes for products, brands, editorial work, and data interfaces.",
  alternates: { canonical: "/explore" },
};

export default function ExplorePage() {
  return <main id="main-content" className="page-shell explore-page">
    <header className="page-intro"><div><p className="eyebrow">Curated library · 24 palettes</p><h1>Color with a point of view.</h1></div><p>Original palettes made and reviewed by Clove Colors. Filter by measurable character, then open any palette as a production-ready system.</p></header>
    <ExploreLibrary palettes={curatedPalettes} />
  </main>;
}
