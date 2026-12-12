import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ModeSummary } from "@/components/contrast-panel";
import { thumbnailColors } from "@/components/previews/paint";
import { PaletteArt } from "@/components/palette-art";
import { PaletteSections } from "@/components/palette-sections";
import { PaletteValues } from "@/components/palette-values";
import { paletteTemplate, previewUrl, templateLabels } from "@/lib/palette-templates";
import { ArrowLeftIcon, ForwardIcon, templateIcons } from "@/components/icons";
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
  const template = paletteTemplate(palette);
  const TemplateIcon = templateIcons[template];
  const query = encodeRecipe(palette.recipe);
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Explore", item: "/explore" },
      { "@type": "ListItem", position: 2, name: palette.name, item: `/palettes/${palette.slug}` },
    ]
  };
  return <main id="main-content" className="page-shell palette-detail-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
    <Link className="back-link" href="/explore"><ArrowLeftIcon/>All palettes</Link>
    <div className="detail-showcase">
      <header className="detail-hero">
        <p><TemplateIcon/>{templateLabels[template]} theme</p>
        <h1>{palette.name}</h1>
        <p>{palette.usageNote}</p>
        <div className="detail-actions">
          <Button render={<Link href={previewUrl(palette)} />}>Preview {templateLabels[template].toLowerCase()} <ForwardIcon/></Button>
          <Button variant="outline" render={<Link href={`/?${query}`} />}>Open in generator</Button>
        </div>
      </header>
      <PaletteSections/>
      <Link className="detail-art" href={previewUrl(palette)} aria-label={`Preview ${palette.name}`}>
        <PaletteArt palette={palette} colors={thumbnailColors(palette, theme)} />
      </Link>
    </div>
    <PaletteValues colors={palette.recipe.colors}/>
    <div className="detail-layout">
      <section>
        <h2>Palette details</h2>
        <dl className="detail-list">
          <div><dt>Use</dt><dd>{palette.properties?.context}</dd></div>
          <div><dt>Tags</dt><dd>{palette.tags?.join(", ")}</dd></div>
          <div><dt>Harmony</dt><dd>{palette.recipe.harmony}</dd></div>
        </dl>
      </section>
      <section>
        <h2>Theme contrast</h2>
        <ModeSummary mode="light" results={theme.contrast.light}/>
        <ModeSummary mode="dark" results={theme.contrast.dark}/>
        <p>Checks cover the generated color pairs only.</p>
      </section>
      <aside className="detail-aside">
        <h2>Original palette</h2>
        <dl className="detail-list">
          <div><dt>Curated by</dt><dd>{palette.provenance?.author}</dd></div>
          <div><dt>Created</dt><dd><PaletteDate date={palette.provenance?.createdAt}/></dd></div>
          <div><dt>Reviewed</dt><dd><PaletteDate date={palette.provenance?.reviewedAt}/></dd></div>
        </dl>
      </aside>
    </div>
  </main>;
}

function PaletteDate({ date }: { date?: string }) {
  if (!date) return null;
  return <time dateTime={date}>{new Date(date).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  })}</time>;
}
