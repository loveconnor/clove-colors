"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { buildTheme } from "@/lib/color/engine";
import { encodeRecipe } from "@/lib/color/share";
import { readCurrentPalette, writeCurrentPalette } from "@/lib/color/storage";
import type { PaletteRecipeV1 } from "@/lib/color/types";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

type Template = "marketing" | "dashboard" | "mobile";

function Marketing() { return <div className="marketing-preview"><div className="preview-nav"><b className="preview-logo">Hearth</b><div><a href="#work">Work</a><a href="#about">About</a><Button className="pv-button">Start a project</Button></div></div><section className="pv-hero"><div className="pv-hero-copy"><span className="eyebrow">Independent studio · 2026</span><h2>Ideas need a place to land.</h2><p>Brand and digital work for teams building useful things with lasting character.</p><Button className="pv-button">See selected work</Button></div><div className="pv-art" aria-label="Abstract composition"><i/><i/><i/></div></section><div className="pv-feature-row"><article><b>01 / Strategy</b><p>Find the useful truth before choosing the form.</p></article><article><b>02 / Identity</b><p>A flexible visual language your team can own.</p></article><article><b>03 / Product</b><p>Interfaces built for attention, comprehension, and change.</p></article></div></div>; }

function Dashboard() { return <div className="dashboard-preview"><aside className="pv-sidebar"><b className="preview-logo">Northstar</b><nav><a href="#overview">Overview</a><a href="#reports">Reports</a><a href="#customers">Customers</a><a href="#settings">Settings</a></nav></aside><main className="pv-dashboard-main"><p className="eyebrow">Tuesday, July 21</p><h2>Good afternoon, Maya.</h2><div className="metric-grid"><article className="metric-card"><span>Active projects</span><strong>18</strong><small>+3 this month</small></article><article className="metric-card"><span>Completion</span><strong>84%</strong><small>6 points above target</small></article><article className="metric-card"><span>Open reviews</span><strong>7</strong><small>2 need attention</small></article></div><section className="chart-card"><b>Weekly activity</b><div className="fake-chart" aria-label="Decorative bar chart"><i style={{height:"44%"}}/><i style={{height:"67%"}}/><i style={{height:"53%"}}/><i style={{height:"82%"}}/><i style={{height:"71%"}}/><i style={{height:"94%"}}/><i style={{height:"76%"}}/></div></section></main></div>; }

function MobileSettings() { return <div className="mobile-preview"><div className="phone-shell"><header className="phone-top"><span>Profile</span><h2>Maya Chen</h2><small>maya@example.com</small></header><div className="settings-list">{[["Account","Personal details and sign-in"],["Appearance","Theme and display"],["Notifications","Email and push preferences"],["Privacy","Data and permissions"],["Help","Guides and support"]].map(([name,detail]) => <Button variant="ghost" key={name}><i aria-hidden="true"/><span><strong>{name}</strong><small>{detail}</small></span><b aria-hidden="true">›</b></Button>)}</div></div></div>; }

export function Visualizer({ recipe = DEFAULT_PALETTE_RECIPE, preferRecipe = false }: { recipe?: PaletteRecipeV1; preferRecipe?: boolean }) {
  const [template, setTemplate] = useState<Template>("marketing");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [activeRecipe, setActiveRecipe] = useState(recipe);
  const theme = useMemo(() => buildTheme(activeRecipe.colors), [activeRecipe.colors]);
  const tokens = theme.modes[mode];
  useEffect(() => {
    if (preferRecipe) {
      writeCurrentPalette(window.localStorage, recipe);
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      const storedRecipe = readCurrentPalette(window.localStorage);
      if (!cancelled && storedRecipe) setActiveRecipe(storedRecipe);
    });
    return () => { cancelled = true; };
  }, [preferRecipe, recipe]);
  const style = {
    "--pv-canvas": tokens.canvas, "--pv-surface": tokens.surface, "--pv-text": tokens["text-primary"], "--pv-text-muted": tokens["text-secondary"], "--pv-border": tokens["border-default"], "--pv-action": tokens["action-primary"], "--pv-action-text": tokens["action-on-primary"], "--pv-primary-1": tokens["action-primary"], "--pv-secondary": tokens["action-secondary"], "--pv-accent": tokens.accent,
  } as CSSProperties;
  return <main id="main-content" className="visualizer-page"><Tabs className="visualizer-tabs" value={template} onValueChange={(value) => setTemplate(value as Template)}><div className="visualizer-bar"><h1>Palette visualizer</h1><TabsList className="template-tabs" aria-label="Preview template">{(["marketing","dashboard","mobile"] as Template[]).map((value) => <TabsTrigger value={value} key={value}>{value === "mobile" ? "Mobile settings" : value}</TabsTrigger>)}</TabsList><Label className="sr-only" htmlFor="preview-mode">Color mode</Label><Select value={mode} onValueChange={(value) => setMode(value as "light" | "dark")}><SelectTrigger id="preview-mode" aria-label="Color mode"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="light">Light mode</SelectItem><SelectItem value="dark">Dark mode</SelectItem></SelectContent></Select><Button asChild variant="outline"><Link href={`/?${encodeRecipe(activeRecipe)}`}>Edit palette</Link></Button></div><div className="preview-frame" style={style}><TabsContent className="preview-panel" value="marketing"><Marketing/></TabsContent><TabsContent className="preview-panel" value="dashboard"><Dashboard/></TabsContent><TabsContent className="preview-panel" value="mobile"><MobileSettings/></TabsContent></div></Tabs></main>;
}
