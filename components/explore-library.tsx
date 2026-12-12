"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, useRef, useState } from "react";
import type { Palette } from "@/lib/color/types";
import { ArrowUpRightIcon, SearchIcon, FiltersIcon, RemoveIcon, CheckIcon, templateIcons } from "./icons";
import { paletteTemplate, previewUrl, templateLabels, templates } from "@/lib/palette-templates";
import type { thumbnailColors } from "./previews/paint";
import { Pager, useViewport } from "./pagination";
import { PaletteArt } from "./palette-art";
import { PaletteStrip } from "./palette-strip";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Popover, PopoverTrigger, PopoverContent, PopoverTitle, PopoverClose } from "./ui/popover";

const families = {
  red: "#e54444", orange: "#f5812a", yellow: "#f8c32d", lime: "#a0cc36", green: "#30af64",
  teal: "#129e90", cyan: "#37bddc", blue: "#3b72ed", violet: "#7053dc", purple: "#ad55d5",
  pink: "#eb659a", brown: "#935e44", gray: "#92979f",
};

const options = {
  temperature: ["warm", "cool", "mixed"],
  chroma: ["muted", "vivid"],
  luminance: ["light", "dark", "balanced"],
  context: ["product", "brand", "editorial", "data"],
} as const;

const filterLabels: Record<keyof typeof options, string> = {
  temperature: "Temperature",
  chroma: "Chroma",
  luminance: "Luminance",
  context: "Use",
};

const sentenceCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

function ColorFamilyFilter({ selected, onToggle }: { selected?: string; onToggle: (family: string) => void }) {
  const [highlight, setHighlight] = useState("");
  return (
    <fieldset>
      <legend>Color family <span aria-hidden="true">{sentenceCase(highlight || selected || "any")}</span></legend>
      <div className="filter-colors">
        {Object.entries(families).map(([family, color]) => (
          <button type="button" key={family} aria-label={sentenceCase(family)}
            aria-pressed={selected === family} onClick={() => onToggle(family)}
            onPointerEnter={() => setHighlight(family)} onPointerLeave={() => setHighlight("")}
            onFocus={() => setHighlight(family)} onBlur={() => setHighlight("")}>
            <span style={{ background: color }}>{selected === family && <CheckIcon/>}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const filterOptions = { ...options, family: Object.keys(families) };
type LibraryProps = { palettes: (Palette & { thumbnail: ReturnType<typeof thumbnailColors> })[] };

// Keep a single history entry for the collection, even while typing a search.
function updateFilters(changes: Record<string, string>) {
  const url = new URL(window.location.href);
  url.searchParams.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", url);
}

export function ExploreLibrary({ palettes }: LibraryProps) {
  const params = useSearchParams();
  const use = templates.find(template => template === params.get("type")) ?? "all";
  const [query, setQuery] = useState(params.get("q") ?? "");
  const searchInput = useRef<HTMLInputElement>(null);
  const filters = Object.fromEntries(Object.entries(filterOptions).map(([key, values]) => [
    key, values.find(value => value === params.get(key)) ?? "",
  ]));
  const changeSearch = (q: string) => {
    setQuery(q);
    updateFilters({ q });
  };
  const toggle = (key: string, value: string) =>
    updateFilters({ [key]: filters[key] === value ? "" : value });
  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const cleared = Object.fromEntries(Object.keys(filters).map(key => [key, ""]));
  const clearAll = () => {
    setQuery("");
    updateFilters({ ...cleared, type: "", q: "" });
  };
  const search = query.trim().toLowerCase();
  const results = palettes.filter((palette) => {
    const template = paletteTemplate(palette);
    const text = [template + "s", palette.name, palette.usageNote, ...(palette.tags ?? []), ...Object.values(palette.properties ?? {}), ...palette.recipe.colors].join(" ").toLowerCase();
    return (use === "all" || template === use) && text.includes(search)
      && Object.entries(filters).every(([key, value]) => !value || palette.properties?.[key as keyof NonNullable<Palette["properties"]>] === value);
  });

  const { width, height } = useViewport();
  const compact = width <= 640;
  const columns = compact ? 1 : width <= 900 ? 2 : width >= 1320 || (width >= 1100 && height <= 820) ? 4 : 3;
  const rows = compact ? Math.max(1, Math.floor((height - 320) / 102)) : height >= 700 ? 2 : 1;
  const size = columns * rows;
  const pages = Math.ceil(results.length / size);
  const page = Math.max(0, Math.min(Math.floor(Number(params.get("page")) || 1), pages) - 1);

  return (
    <div className="explore-library" style={{ "--columns": columns } as CSSProperties}>
      <header className="collection-title">
        <h1>Color themes</h1>
        <p>Open a preview to try the theme, or select its name to see the colors.</p>
      </header>
      <div className="filter-panel" role="group" aria-label="Palette filters">
        <div className="filter-search">
          <div className="collection-types" role="group" aria-label="Theme type">
            {(["all", ...templates] as const).map(template => {
              const Icon = templateIcons[template];
              return (
                <Button variant="ghost" key={template} aria-pressed={use === template}
                  onClick={() => updateFilters({ type: template === "all" ? "" : template })}>
                  <Icon/>{template === "all" ? "All" : templateLabels[template] + "s"}
                </Button>
              );
            })}
          </div>
          <span className="result-count" role="status">{results.length} {results.length === 1 ? "theme" : "themes"}</span>
          <Field>
            <FieldLabel className="sr-only" htmlFor="palette-search">Search</FieldLabel>
            <SearchIcon/>
            <Input ref={searchInput} id="palette-search" type="search" value={query} onChange={(event) => changeSearch(event.target.value)} placeholder="Search themes" />
            {query && (
              <Button className="clear-search" variant="ghost" size="icon-sm" aria-label="Clear search"
                onClick={() => { changeSearch(""); searchInput.current?.focus(); }}>
                <RemoveIcon />
              </Button>
            )}
          </Field>
          <Popover>
            <PopoverTrigger render={<Button variant="outline" className="filter-trigger" />}>
              <FiltersIcon/> Filters{activeFilterCount > 0 && <span className="saved-count">{activeFilterCount}</span>}
            </PopoverTrigger>
            <PopoverContent className="theme-filters" align="end" sideOffset={8} collisionAvoidance={{ side: "shift", align: "shift" }}>
              <div className="filter-heading">
                <PopoverTitle>Filters</PopoverTitle>
                <PopoverClose render={<Button variant="ghost" size="icon-sm" aria-label="Close filters" />}><RemoveIcon /></PopoverClose>
              </div>
              <ColorFamilyFilter selected={filters.family} onToggle={family => toggle("family", family)} />
              {(Object.keys(options) as Array<keyof typeof options>).map(key => (
                <div className="filter-row" key={key} role="group" aria-label={filterLabels[key]}>
                  <span>{filterLabels[key]}</span>
                  <div>
                    {options[key].map(value => (
                      <Button variant="ghost" size="sm" key={value} aria-pressed={filters[key] === value}
                        onClick={() => toggle(key, value)}>{sentenceCase(value)}</Button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="filter-actions">
                <Button variant="ghost" disabled={!activeFilterCount} onClick={() => updateFilters(cleared)}>Reset</Button>
                <PopoverClose render={<Button />}>Show {results.length} {results.length === 1 ? "theme" : "themes"}</PopoverClose>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <section className="explore-results" aria-label="Palette results">
        <div className="palette-grid">
          {results.slice(page * size, (page + 1) * size).map((palette) => (
            <article className="palette-card" key={palette.slug}>
              <Link className="art-link" href={previewUrl(palette)} aria-label={`Preview ${palette.name} ${paletteTemplate(palette)}`}>
                <PaletteArt palette={palette} colors={palette.thumbnail}/>
                <span><span>Preview</span><ArrowUpRightIcon/></span>
              </Link>
              <Link className="palette-card__body" href={`/palettes/${palette.slug}`}>
                <div>
                  <h2>{palette.name}<ArrowUpRightIcon className="palette-card__arrow"/></h2>
                  <p>{templateLabels[paletteTemplate(palette)]} · {sentenceCase(palette.properties?.temperature ?? "")}</p>
                </div>
                <PaletteStrip colors={palette.recipe.colors} />
              </Link>
            </article>
          ))}
          {!results.length && (
            <div className="empty-state">
              <h2>No matching palettes</h2>
              <p>Try a different search or clear the filters.</p>
              <Button variant="outline" onClick={clearAll}>Clear filters</Button>
            </div>
          )}
        </div>
        <Pager label="themes" page={page} pages={pages}
          onChange={next => updateFilters({ page: next ? String(next + 1) : "" })}/>
      </section>
    </div>
  );
}
