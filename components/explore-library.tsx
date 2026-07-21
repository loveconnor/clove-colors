"use client";

import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { Palette } from "@/lib/color/types";
import { PaletteStrip } from "./palette-strip";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const options = {
  family: ["blue", "brown", "cyan", "gray", "green", "lime", "orange", "pink", "purple", "red", "teal", "violet", "yellow"],
  temperature: ["warm", "cool", "mixed"],
  chroma: ["muted", "vivid"],
  luminance: ["light", "dark", "balanced"],
  context: ["product", "brand", "editorial", "data"],
} as const;

export function ExploreLibrary({ palettes }: { palettes: Palette[] }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const results = useMemo(() => palettes.filter((palette) => {
    const text = [palette.name, palette.usageNote, ...(palette.tags ?? []), palette.properties?.family].join(" ").toLowerCase();
    return (!query || text.includes(query.toLowerCase()))
      && Object.entries(filters).every(([key, value]) => !value || palette.properties?.[key as keyof NonNullable<Palette["properties"]>] === value);
  }), [filters, palettes, query]);

  return <div className="explore-library">
    <div className="filter-panel" aria-label="Palette filters">
      <Field><FieldLabel htmlFor="palette-search">Search</FieldLabel><Input id="palette-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, tag, or color family" /></Field>
      {Object.entries(options).map(([key, values]) => <Field key={key}><FieldLabel htmlFor={`filter-${key}`}>{key}</FieldLabel><Select value={filters[key] || "any"} onValueChange={(value) => setFilters((current) => ({ ...current, [key]: value === "any" ? "" : value }))}><SelectTrigger id={`filter-${key}`}><SelectValue>{filters[key] || "Any"}</SelectValue></SelectTrigger><SelectContent><SelectItem value="any">Any</SelectItem>{values.map((value) => <SelectItem value={value} key={value}>{value}</SelectItem>)}</SelectContent></Select></Field>)}
    </div>
    <div className="explore-results" tabIndex={0} aria-label="Palette results">
      <p className="results-count" aria-live="polite">{results.length} original palettes</p>
      <div className="palette-grid">
        {results.map((palette) => <Link className="palette-card" href={`/palettes/${palette.slug}`} key={palette.slug}>
          <PaletteStrip compact colors={palette.recipe.colors} labelled={false} />
          <div className="palette-card__body"><h2>{palette.name}</h2><ArrowUpRightIcon className="palette-card__arrow" strokeWidth={1.8} aria-hidden="true" focusable="false"/><p>{palette.usageNote}</p><ul className="tag-list">{palette.tags?.slice(0, 3).map((tag) => <li key={tag}><Badge variant="outline">{tag}</Badge></li>)}</ul></div>
        </Link>)}
        {!results.length && <div className="empty-state"><h2>No palette fits those filters.</h2><p>Clear a filter or try a broader search term.</p><Button variant="outline" onClick={() => { setQuery(""); setFilters({}); }}>Clear filters</Button></div>}
      </div>
    </div>
  </div>;
}
