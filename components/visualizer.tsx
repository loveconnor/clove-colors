"use client";

import "./previews/art.css";
import "./previews/studio.css";
import "./previews/dashboard.css";
import "./previews/music.css";
import "./visualizer.css";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { buildTheme, repairThemeContrast } from "@/lib/color/engine";
import { honestThemeVariables } from "@/lib/color/honest-theme";
import { encodeRecipe } from "@/lib/color/share";
import { readCurrentPalette } from "@/lib/color/storage";
import type { Palette, PaletteRecipeV1, RoleAssignments } from "@/lib/color/types";
import { Studio } from "./previews/studio";
import { Dashboard } from "./previews/dashboard";
import { Music } from "./previews/music";
import { featuredTrack, previewPaint, studioProject } from "./previews/paint";
import { paletteTemplate, templateLabels, templates, type Template } from "@/lib/palette-templates";
import { Button } from "./ui/button";
import { useColorCopy } from "./use-color-copy";
import { PaletteStrip } from "./palette-strip";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./ui/popover";
import { CheckIcon, ChevronDownIcon, CopyIcon, MoonIcon, SunIcon, templateIcons } from "./icons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

type Mode = "light" | "dark";

const modeItems: Record<Mode, string> = { light: "Light mode", dark: "Dark mode" };

// The roles each template paints with, in the order a reader meets them.
const legendRoles = [
  { token: "canvas", label: "Canvas" },
  { token: "surface", label: "Surface" },
  { token: "text-primary", label: "Text" },
  { token: "action-primary", label: "Action" },
  { token: "action-secondary", label: "Secondary" },
  { token: "accent", label: "Accent" },
] as const;

interface VisualizerProps {
  palette?: Palette;
  recipe?: PaletteRecipeV1;
  assignments?: RoleAssignments;
  repair?: boolean;
  initialMode?: Mode;
  initialTemplate?: Template;
}

function ThemeLegend({ mode, tokens }: { mode: Mode; tokens: Record<string, string> }) {
  const { copy, copied, error } = useColorCopy();
  return (
    <PopoverContent className="visualizer-legend" align="start" sideOffset={10}>
      <PopoverTitle>{modeItems[mode]} colors</PopoverTitle>
      <p>Copy a color from this preview.</p>
      <ul>
        {legendRoles.map(({ token, label }) => (
          <li key={token}>
            <Button variant="ghost" onClick={() => copy(tokens[token].toUpperCase(), token)} aria-label={`Copy ${label} ${tokens[token]}`}>
              <span className="legend-chip" style={{ background: tokens[token] }} aria-hidden="true"/>
              {label}
              <code>{tokens[token].toUpperCase()}</code>
              {copied === token ? <CheckIcon/> : <CopyIcon/>}
            </Button>
          </li>
        ))}
      </ul>
      <span role="status" className={error ? "" : "sr-only"}>
        {error ? "Allow clipboard access to copy a color." : copied && `${tokens[copied]} copied.`}
      </span>
    </PopoverContent>
  );
}

export function Visualizer({ palette, recipe, assignments, repair, initialMode, initialTemplate }: VisualizerProps) {
  const [template, setTemplate] = useState<Template>(initialTemplate ?? (palette ? paletteTemplate(palette) : "website"));
  const [mode, setMode] = useState<Mode>(initialMode ?? (palette?.properties?.luminance === "dark" ? "dark" : "light"));
  const [activeRecipe, setActiveRecipe] = useState(palette?.recipe ?? recipe ?? DEFAULT_PALETTE_RECIPE);
  const theme = useMemo(() => {
    const base = buildTheme(activeRecipe.colors, assignments);
    return repair ? repairThemeContrast(base) : base;
  }, [activeRecipe.colors, assignments, repair]);
  const tokens = theme.modes[mode];
  const frameStyle = useMemo(() => ({
    ...honestThemeVariables(theme, mode),
    ...previewPaint(activeRecipe.colors),
  }) as CSSProperties, [activeRecipe.colors, theme, mode]);
  const controls = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  function changeMode() {
    const next = mode === "light" ? "dark" : "light";
    const url = new URL(window.location.href);
    url.searchParams.set("mode", next);
    window.history.replaceState(null, "", url);
    setMode(next);
  }

  function switchTemplate(next: Template) {
    const url = new URL(window.location.href);
    url.searchParams.set("template", next);
    url.hash = "";
    window.history.replaceState(null, "", url);
    setTemplate(next);
    if (controls.current && frame.current && frame.current.getBoundingClientRect().top < controls.current.offsetHeight) {
      controls.current.parentElement?.scrollIntoView({ behavior: "instant" });
    }
  }

  useEffect(() => {
    if (palette || recipe) return;
    let cancelled = false;
    queueMicrotask(() => {
      const storedRecipe = readCurrentPalette(window.localStorage);
      if (!cancelled && storedRecipe) setActiveRecipe(storedRecipe);
    });
    return () => { cancelled = true; };
  }, [palette, recipe]);

  return (
    <main id="main-content" className="visualizer-page">
      <Tabs className="visualizer-tabs" value={template} onValueChange={(value) => switchTemplate(value as Template)}>
        <div className="preview-controls" ref={controls}>
          <div className="preview-title">
            <Popover>
              <PopoverTrigger render={<Button variant="outline" aria-label="View theme colors" />}>
                <PaletteStrip colors={activeRecipe.colors}/><ChevronDownIcon/>
              </PopoverTrigger>
              <ThemeLegend mode={mode} tokens={tokens} />
            </Popover>
            <div>
              <h1>{palette?.name ?? "Palette visualizer"}</h1>
              <p>HonestUI sample</p>
            </div>
          </div>
          <TabsList className="template-tabs w-fit" aria-label="Preview template">
            {templates.map(value => {
              const Icon = templateIcons[value];
              return <TabsTrigger value={value} key={value}><Icon/>{templateLabels[value]}</TabsTrigger>;
            })}
          </TabsList>
          <div className="preview-options">
            <Button variant="ghost" aria-label={`${modeItems[mode]}, switch to ${mode === "light" ? "dark" : "light"} mode`}
              title={mode === "light" ? "Switch to dark mode" : "Switch to light mode"} onClick={changeMode}>
              {mode === "light" ? <SunIcon/> : <MoonIcon/>}
              <span>{modeItems[mode]}</span>
            </Button>
            <Button render={<Link href={`/?${encodeRecipe(activeRecipe)}`} />}>Edit palette</Button>
          </div>
        </div>
        <div className="preview-frame" data-theme={mode} style={frameStyle} ref={frame}>
          <TabsContent className="preview-panel" value="website">
            <Studio start={studioProject(palette)} />
          </TabsContent>
          <TabsContent className="preview-panel" value="dashboard">
            <Dashboard/>
          </TabsContent>
          <TabsContent className="preview-panel" value="app">
            <Music start={featuredTrack(palette)}/>
          </TabsContent>
        </div>
      </Tabs>
    </main>
  );
}
