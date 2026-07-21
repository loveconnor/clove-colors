import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaletteStrip } from "@/components/palette-strip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buildTheme } from "@/lib/color/engine";
import { encodeRecipe } from "@/lib/color/share";
import { curatedPalettes, getPalette } from "@/lib/palettes";

export function generateStaticParams() { return curatedPalettes.map((palette) => ({ slug: palette.slug! })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const palette = getPalette((await params).slug);
  if (!palette) return {};
  return {
    title: palette.name,
    description: palette.usageNote,
    alternates: { canonical: `/palettes/${palette.slug}` },
    openGraph: { title: `${palette.name} color palette`, description: palette.usageNote, type: "article" },
  };
}

export default async function PalettePage({ params }: { params: Promise<{ slug: string }> }) {
  const palette = getPalette((await params).slug);
  if (!palette) notFound();
  const theme = buildTheme(palette.recipe.colors);
  const passed = [...theme.contrast.light, ...theme.contrast.dark].filter((result) => result.passes).length;
  const total = theme.contrast.light.length + theme.contrast.dark.length;
  const query = encodeRecipe(palette.recipe);
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Explore", item: "/explore" },
      { "@type": "ListItem", position: 2, name: palette.name, item: `/palettes/${palette.slug}` },
    ]
  };
  return <main id="main-content" className="page-shell palette-detail-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <header className="detail-hero"><p className="eyebrow">Original palette · {palette.properties?.context}</p><h1>{palette.name}</h1><div className="detail-meta"><ul className="tag-list">{palette.tags?.map((tag) => <li key={tag}><Badge variant="outline">{tag}</Badge></li>)}</ul><div className="detail-actions"><Button asChild variant="outline"><Link href={`/?${query}`}>Open in generator</Link></Button><Button asChild><Link href={`/visualize?${query}`}>Preview interfaces</Link></Button></div></div></header>
    <PaletteStrip colors={palette.recipe.colors} />
    <div className="detail-layout"><div className="detail-content"><section><p className="eyebrow">Usage note</p><h2>Where this palette works</h2><p>{palette.usageNote}</p></section><section><p className="eyebrow">Rendered pair audit</p><h2>Contrast, checked role by role</h2><p>This audit checks the semantic roles generated from this palette. It does not claim that every possible color combination is accessible.</p><div className="mini-audit"><article><strong>{passed}/{total}</strong><span>role pairs meet their stated WCAG threshold</span></article><article><strong>{theme.unresolvedViolations.length}</strong><span>pair{theme.unresolvedViolations.length === 1 ? "" : "s"} need an alternative or different assignment</span></article></div></section></div>
      <aside className="detail-aside"><p className="eyebrow">Provenance</p><h2>Made here, not scraped.</h2><dl className="provenance-list"><div><dt>Author</dt><dd>{palette.provenance?.author}</dd></div><div><dt>Created</dt><dd>{palette.provenance?.createdAt}</dd></div><div><dt>Reviewed</dt><dd>{palette.provenance?.reviewedAt}</dd></div><div><dt>Method</dt><dd>Original curation</dd></div><div><dt>Structure</dt><dd>Free harmony</dd></div></dl></aside>
    </div>
  </main>;
}
