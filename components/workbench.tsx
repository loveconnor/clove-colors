"use client";

import Link from "next/link";
import { ArrowLeftIcon as UndoArrowIcon, ArrowRightIcon as RedoArrowIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { bestTextColor, buildTheme, createPaletteRecipe, parseColor, regeneratePalette, repairThemeContrast, suggestRoleAssignments } from "@/lib/color/engine";
import { exportSvg, exportTheme } from "@/lib/color/exports";
import { encodeRecipe } from "@/lib/color/share";
import { CURRENT_PALETTE_STORAGE_KEY, readCurrentPalette, writeCurrentPalette } from "@/lib/color/storage";
import { HARMONIES, RAMP_STEPS, type ExportFormat, type PaletteRecipeV1, type RoleAssignments, type SavedPaletteV1 } from "@/lib/color/types";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, CopyIcon, DownloadIcon, LockIcon, MinusIcon, PlusIcon, SparkIcon, UnlockIcon } from "./icons";
import { SavedPalettes } from "./saved-palettes";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { ButtonGroup, ButtonGroupText } from "./ui/button-group";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Kbd } from "./ui/kbd";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

type View = "palette" | "system";
interface WorkbenchSnapshot {
  recipe: PaletteRecipeV1;
  assignments: RoleAssignments;
}
interface WorkbenchState {
  recipe: PaletteRecipeV1;
  assignments: RoleAssignments;
  past: WorkbenchSnapshot[];
  future: WorkbenchSnapshot[];
  view: View;
  announcement: string;
  error?: string;
}
type Action =
  | { type: "commit"; recipe: PaletteRecipeV1; assignments?: RoleAssignments; announcement: string }
  | { type: "load"; recipe: PaletteRecipeV1; assignments: RoleAssignments; announcement?: string }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "assignments"; assignments: RoleAssignments }
  | { type: "view"; view: View }
  | { type: "announce"; message: string }
  | { type: "error"; message?: string };

function freshRecipeSeed() {
  const value = new Uint32Array(1);
  globalThis.crypto.getRandomValues(value);
  return value[0] & 0x7fffffff;
}

function currentSnapshot(state: WorkbenchState): WorkbenchSnapshot {
  return { recipe: state.recipe, assignments: state.assignments };
}

function remapAssignmentsAfterRemoval(
  assignments: RoleAssignments,
  removedIndex: number,
  remainingColors: string[],
): RoleAssignments {
  const suggestions = suggestRoleAssignments(remainingColors);
  const remap = (role: keyof RoleAssignments) => {
    const assignedIndex = assignments[role];
    if (assignedIndex === removedIndex) return suggestions[role];
    return assignedIndex > removedIndex ? assignedIndex - 1 : assignedIndex;
  };

  return {
    primary: remap("primary"),
    secondary: remap("secondary"),
    accent: remap("accent"),
    neutral: remap("neutral"),
  };
}

function remapAssignmentsAfterMove(
  assignments: RoleAssignments,
  sourceIndex: number,
  targetIndex: number,
): RoleAssignments {
  const remap = (assignedIndex: number) => {
    if (assignedIndex === sourceIndex) return targetIndex;
    if (assignedIndex === targetIndex) return sourceIndex;
    return assignedIndex;
  };

  return {
    primary: remap(assignments.primary),
    secondary: remap(assignments.secondary),
    accent: remap(assignments.accent),
    neutral: remap(assignments.neutral),
  };
}

function reducer(state: WorkbenchState, action: Action): WorkbenchState {
  switch (action.type) {
    case "commit":
      return {
        ...state,
        recipe: action.recipe,
        assignments: action.assignments ?? state.assignments,
        past: [...state.past, currentSnapshot(state)].slice(-20),
        future: [],
        announcement: action.announcement,
        error: undefined,
      };
    case "load": return { ...state, recipe: action.recipe, assignments: action.assignments, past: [], future: [], announcement: action.announcement ?? "Shared palette loaded.", error: undefined };
    case "undo": {
      const previous = state.past.at(-1);
      return previous ? { ...state, ...previous, past: state.past.slice(0, -1), future: [currentSnapshot(state), ...state.future].slice(0, 20), announcement: "Last palette change undone." } : state;
    }
    case "redo": {
      const next = state.future[0];
      return next ? { ...state, ...next, past: [...state.past, currentSnapshot(state)].slice(-20), future: state.future.slice(1), announcement: "Palette change restored." } : state;
    }
    case "assignments": return { ...state, assignments: action.assignments };
    case "view": return { ...state, view: action.view, announcement: action.view === "system" ? "System view opened." : "Palette view opened." };
    case "announce": return { ...state, announcement: action.message };
    case "error": return { ...state, error: action.message };
  }
}

function download(filename: string, content: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportFileExtension(format: ExportFormat) {
  if (format === "dtcg" || format === "json") return "json";
  if (format === "svg") return "svg";
  return "css";
}

function exportFormatLabel(format: ExportFormat) {
  switch (format) {
    case "css": return "OKLCH CSS";
    case "css-hex": return "Hex CSS";
    case "tailwind": return "Tailwind CSS";
    case "dtcg": return "DTCG JSON";
    case "json": return "JSON";
    case "svg": return "SVG";
  }
}

async function downloadPng(colors: string[]) {
  const width = 3840;
  const height = 2160;
  const svg = exportSvg(colors, "Clove Colors palette", { width, height, includeBranding: false });
  const image = new Image();
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("The palette image could not be created."));
      image.src = svgUrl;
    });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot create the palette image.");
  context.drawImage(image, 0, 0, width, height);
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The palette image could not be encoded.")), "image/png");
  });
  const url = URL.createObjectURL(png);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "clove-colors-palette.png";
  anchor.click();
  URL.revokeObjectURL(url);
}

export function Workbench({ initialRecipe = DEFAULT_PALETTE_RECIPE, initialError, preferInitialRecipe = false }: { initialRecipe?: PaletteRecipeV1; initialError?: string; preferInitialRecipe?: boolean }) {
  const shouldPreferInitialRecipe = preferInitialRecipe || Boolean(initialError);
  const [state, dispatch] = useReducer(reducer, { recipe: initialRecipe, assignments: suggestRoleAssignments(initialRecipe.colors), past: [], future: [], view: "palette", announcement: shouldPreferInitialRecipe && !initialError ? "Shared palette loaded." : "", error: initialError });
  const [isContrastRepaired, setIsContrastRepaired] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("css");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [copyConfirmation, setCopyConfirmation] = useState<string>();
  const copyConfirmationTimer = useRef<number | undefined>(undefined);
  const [storageReady, setStorageReady] = useState(shouldPreferInitialRecipe);
  const baseTheme = useMemo(() => buildTheme(state.recipe.colors, state.assignments), [state.recipe.colors, state.assignments]);
  const theme = useMemo(() => isContrastRepaired ? repairThemeContrast(baseTheme) : baseTheme, [baseTheme, isContrastRepaired]);
  const exportText = useMemo(() => exportTheme(theme, exportFormat), [theme, exportFormat]);

  const randomize = useCallback(() => {
    dispatch({ type: "commit", recipe: regeneratePalette(state.recipe, freshRecipeSeed()), announcement: "Unlocked colors regenerated." });
  }, [state.recipe]);

  useEffect(() => {
    let cancelled = false;
    if (!shouldPreferInitialRecipe) queueMicrotask(() => {
      if (cancelled) return;
      const storedRecipe = readCurrentPalette(window.localStorage);
      if (storedRecipe) {
        dispatch({ type: "load", recipe: storedRecipe, assignments: suggestRoleAssignments(storedRecipe.colors), announcement: "Your last working palette was restored." });
        setIsContrastRepaired(false);
      }
      setStorageReady(true);
    });

    const syncCurrentPalette = (event: StorageEvent) => {
      if (event.key !== CURRENT_PALETTE_STORAGE_KEY) return;
      const storedRecipe = readCurrentPalette(window.localStorage);
      if (!storedRecipe) return;
      dispatch({ type: "load", recipe: storedRecipe, assignments: suggestRoleAssignments(storedRecipe.colors), announcement: "The working palette was updated from another tab." });
      setIsContrastRepaired(false);
    };
    window.addEventListener("storage", syncCurrentPalette);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", syncCurrentPalette);
    };
  }, [shouldPreferInitialRecipe]);

  useEffect(() => {
    if (storageReady) writeCurrentPalette(window.localStorage, state.recipe);
  }, [state.recipe, storageReady]);

  useEffect(() => () => window.clearTimeout(copyConfirmationTimer.current), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName) || target.isContentEditable) return;
      if (event.code === "Space") {
        event.preventDefault();
        randomize();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? "redo" : "undo" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [randomize]);

  const commit = (recipe: PaletteRecipeV1, message: string, assignments?: RoleAssignments) => dispatch({ type: "commit", recipe, assignments, announcement: message });
  const changeHarmony = (harmony: PaletteRecipeV1["harmony"]) => {
    const lockedColors = state.recipe.colors.flatMap((color, index) => state.recipe.locked[index] ? [{ index, color }] : []);
    commit(createPaletteRecipe(state.recipe.colors.length, harmony, freshRecipeSeed(), lockedColors), `${harmony} harmony applied.`);
  };
  const toggleLock = (index: number) => commit({ ...state.recipe, locked: state.recipe.locked.map((value, item) => item === index ? !value : value) }, state.recipe.locked[index] ? `Color ${index + 1} unlocked.` : `Color ${index + 1} locked.`);
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.recipe.colors.length) return;
    const colors = [...state.recipe.colors];
    const locked = [...state.recipe.locked];
    [colors[index], colors[target]] = [colors[target], colors[index]];
    [locked[index], locked[target]] = [locked[target], locked[index]];
    commit(
      { ...state.recipe, colors, locked },
      `Color ${index + 1} moved ${direction < 0 ? "left" : "right"}.`,
      remapAssignmentsAfterMove(state.assignments, index, target),
    );
  };
  const editColor = (index: number, input: string) => {
    try {
      const color = parseColor(input).hex;
      commit({ ...state.recipe, colors: state.recipe.colors.map((value, item) => item === index ? color : value) }, `Color ${index + 1} changed to ${color}.`);
    } catch (error) {
      dispatch({ type: "error", message: error instanceof Error ? error.message : "That color is not valid." });
    }
  };
  const addColor = () => {
    if (state.recipe.colors.length >= 10) return;
    const existingColors = state.recipe.colors.map((color, index) => ({ index, color }));
    const generated = createPaletteRecipe(state.recipe.colors.length + 1, state.recipe.harmony, freshRecipeSeed(), existingColors);
    commit({ ...generated, locked: [...state.recipe.locked, false] }, "Color added.");
  };
  const removeColor = () => {
    if (state.recipe.colors.length <= 3) return;
    removeColorAt(state.recipe.colors.length - 1);
  };
  const removeColorAt = (index: number) => {
    if (state.recipe.colors.length <= 3) return;
    const colors = state.recipe.colors.filter((_, item) => item !== index);
    commit(
      { ...state.recipe, colors, locked: state.recipe.locked.filter((_, item) => item !== index) },
      `Color ${index + 1} removed.`,
      remapAssignmentsAfterRemoval(state.assignments, index, colors),
    );
  };
  const showCopyConfirmation = (target: string, message: string) => {
    window.clearTimeout(copyConfirmationTimer.current);
    setCopyConfirmation(target);
    dispatch({ type: "announce", message });
    copyConfirmationTimer.current = window.setTimeout(() => setCopyConfirmation(undefined), 1600);
  };
  const copyColor = async (color: string, index: number) => {
    try {
      await navigator.clipboard.writeText(color);
      showCopyConfirmation(`color-${index}`, `${color} copied.`);
    } catch {
      dispatch({ type: "error", message: "The color could not be copied. Check this browser's clipboard permissions and try again." });
    }
  };
  const copyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      showCopyConfirmation("export", `${exportFormatLabel(exportFormat)} copied.`);
    } catch {
      dispatch({ type: "error", message: "The export could not be copied. Check this browser's clipboard permissions and try again." });
    }
  };
  const downloadPalettePng = async () => {
    try {
      await downloadPng(state.recipe.colors);
      dispatch({ type: "announce", message: "4K PNG downloaded." });
    } catch (error) {
      dispatch({
        type: "error",
        message: error instanceof Error ? error.message : "The palette image could not be downloaded.",
      });
    }
  };
  const reset = () => {
    window.history.replaceState({}, "", "/");
    dispatch({ type: "load", recipe: DEFAULT_PALETTE_RECIPE, assignments: suggestRoleAssignments(DEFAULT_PALETTE_RECIPE.colors) });
    dispatch({ type: "error", message: undefined });
    setIsContrastRepaired(false);
  };
  const loadSavedPalette = (palette: SavedPaletteV1) => {
    window.history.replaceState({}, "", "/");
    writeCurrentPalette(window.localStorage, palette.recipe);
    commit(palette.recipe, `${palette.name} loaded.`, suggestRoleAssignments(palette.recipe.colors));
    setIsContrastRepaired(false);
  };
  const repairContrast = () => {
    const repairedTheme = repairThemeContrast(baseTheme);
    const repairedCount = baseTheme.unresolvedViolations.length - repairedTheme.unresolvedViolations.length;
    setIsContrastRepaired(true);
    dispatch({
      type: "announce",
      message: repairedTheme.unresolvedViolations.length
        ? `${repairedCount} role pairs fixed and handoff values updated. ${repairedTheme.unresolvedViolations.length} still need attention.`
        : `${repairedCount} role pairs fixed. Handoff values updated. All tested pairs now meet their thresholds.`,
    });
  };
  const undoContrastRepair = () => {
    setIsContrastRepaired(false);
    dispatch({
      type: "announce",
      message: `Automatic contrast fixes removed. ${baseTheme.unresolvedViolations.length} role pairs need attention.`,
    });
  };

  return (
    <section className="workbench" aria-labelledby="workbench-title">
      <div className="workbench-toolbar">
        <div className="workbench-heading">
          <p className="eyebrow">Chromatic workbench</p>
          <h1 id="workbench-title">Build color that survives the handoff.</h1>
        </div>
        <ButtonGroup className="view-switch" aria-label="Workflow stage">
          <Button variant="ghost" aria-pressed={state.view === "palette"} className={state.view === "palette" ? "is-active" : ""} onClick={() => dispatch({ type: "view", view: "palette" })}>1. Palette</Button>
          <Button variant="ghost" aria-pressed={state.view === "system"} className={state.view === "system" ? "is-active" : ""} onClick={() => dispatch({ type: "view", view: "system" })}>2. System</Button>
        </ButtonGroup>
      </div>

      {state.error && (
        <div className="notice notice--error" role="alert">
          <AlertIcon/><span>{state.error}</span><Button variant="link" onClick={reset}>Reset palette</Button>
        </div>
      )}

      {state.view === "palette" ? (
        <div className="palette-workspace">
          <div className="generator-controls" aria-label="Palette controls">
            <Field className="harmony-field">
              <FieldLabel htmlFor="harmony-select">Harmony</FieldLabel>
              <Select value={state.recipe.harmony} onValueChange={(value) => changeHarmony(value as PaletteRecipeV1["harmony"])}>
                <SelectTrigger id="harmony-select"><SelectValue /></SelectTrigger>
                <SelectContent>{HARMONIES.map((harmony) => <SelectItem value={harmony} key={harmony}>{harmony.replace("-", " ").replace(/^./, (letter) => letter.toUpperCase())}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <ButtonGroup className="control-cluster" aria-label={`${state.recipe.colors.length} colors`}>
              <Button variant="ghost" size="icon" onClick={removeColor} disabled={state.recipe.colors.length <= 3} aria-label="Remove last color"><MinusIcon/></Button>
              <ButtonGroupText asChild><output>{state.recipe.colors.length} colors</output></ButtonGroupText>
              <Button variant="ghost" size="icon" onClick={addColor} disabled={state.recipe.colors.length >= 10} aria-label="Add color"><PlusIcon/></Button>
            </ButtonGroup>
            <ButtonGroup className="control-cluster history-controls" aria-label="Palette history">
              <Button variant="ghost" size="icon" onClick={() => dispatch({ type: "undo" })} disabled={!state.past.length} aria-label="Undo"><UndoArrowIcon aria-hidden="true" focusable="false"/></Button>
              <Button variant="ghost" size="icon" onClick={() => dispatch({ type: "redo" })} disabled={!state.future.length} aria-label="Redo"><RedoArrowIcon aria-hidden="true" focusable="false"/></Button>
            </ButtonGroup>
            <Button variant="signal" onClick={randomize}><SparkIcon data-icon="inline-start"/>Generate <Kbd>Space</Kbd></Button>
            <SavedPalettes
              recipe={state.recipe}
              onLoad={loadSavedPalette}
              onAnnounce={(message) => dispatch({ type: "announce", message })}
              libraryPrefix={<Button className="shortcut-toggle" variant="link" onClick={() => setShowShortcuts((value) => !value)} aria-expanded={showShortcuts}>Shortcuts</Button>}
            />
          </div>
          {showShortcuts && <p className="shortcut-note"><Kbd>Space</Kbd> regenerate unlocked colors · <Kbd>⌘ Z</Kbd> undo · <Kbd>⇧ ⌘ Z</Kbd> redo</p>}
          <div className="swatch-workspace">
            {state.recipe.colors.map((color, index) => {
              const textColor = bestTextColor(color);
              return (
                <article className="workbench-swatch" style={{ background: color, color: textColor }} key={`${index}-${color}`}>
                  <ButtonGroup className="swatch-actions" aria-label={`Actions for ${color}`}>
                    <Button variant="ghost" size="icon" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${color} left`}><ArrowLeftIcon/></Button>
                    <Button variant="ghost" size="icon" onClick={() => move(index, 1)} disabled={index === state.recipe.colors.length - 1} aria-label={`Move ${color} right`}><ArrowRightIcon/></Button>
                    <Button variant="ghost" size="icon" onClick={() => toggleLock(index)} aria-label={`${state.recipe.locked[index] ? "Unlock" : "Lock"} ${color}`}>{state.recipe.locked[index] ? <LockIcon/> : <UnlockIcon/>}</Button>
                    <Button variant="ghost" size="icon" onClick={() => removeColorAt(index)} disabled={state.recipe.colors.length <= 3} aria-label={`Remove ${color}`}><MinusIcon/></Button>
                  </ButtonGroup>
                  <div className="swatch-value">
                    <label htmlFor={`color-${index}`}>Color {index + 1}</label>
                    <Input id={`color-${index}`} defaultValue={color} key={color} onBlur={(event) => editColor(index, event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }} />
                    <Button className="copy-control" variant="ghost" size="icon" aria-label={`Copy ${color}`} data-copy-state={copyConfirmation === `color-${index}` ? "copied" : "idle"} onClick={() => copyColor(color, index)}>{copyConfirmation === `color-${index}` ? <CheckIcon/> : <CopyIcon/>}</Button>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="next-step-bar">
            <div><span>Palette feels right?</span><p>Map it to roles, ramps, modes, and contrast pairs.</p></div>
            <Button onClick={() => { dispatch({ type: "assignments", assignments: suggestRoleAssignments(state.recipe.colors) }); setIsContrastRepaired(false); dispatch({ type: "view", view: "system" }); }}>Make it usable <ArrowRightIcon data-icon="inline-end"/></Button>
          </div>
        </div>
      ) : (
        <div className="system-workspace">
          <aside className="system-inspector" aria-label="Role assignments">
            <div><p className="eyebrow">Automatic mapping</p><h2>Give every color a job.</h2><p>Suggestions are based on chroma and distance. You remain in control.</p></div>
            {(Object.keys(state.assignments) as Array<keyof RoleAssignments>).map((role) => (
              <Field key={role}>
                <FieldLabel htmlFor={`role-${role}`}>{role}</FieldLabel>
                <Select value={String(state.assignments[role])} onValueChange={(selected) => { dispatch({ type: "assignments", assignments: { ...state.assignments, [role]: Number(selected) } }); setIsContrastRepaired(false); }}>
                  <SelectTrigger id={`role-${role}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{state.recipe.colors.map((color, index) => <SelectItem value={String(index)} key={`${role}-${color}`}>{color}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            ))}
            <Button variant="outline" onClick={() => dispatch({ type: "view", view: "palette" })}><ArrowLeftIcon data-icon="inline-start"/>Back to palette</Button>
            <Button asChild><Link href={`/visualize?${encodeRecipe(state.recipe)}`}>Open visualizer <ArrowRightIcon data-icon="inline-end"/></Link></Button>
          </aside>
          <div className="system-output">
            <section className="system-section" aria-labelledby="ramps-title">
              <div className="section-heading"><div><p className="eyebrow">Primitives</p><h2 id="ramps-title">Eight coordinated ramps</h2></div><p>Each row runs from 50 to 950 in perceptual lightness order.</p></div>
              <div className="ramp-table" role="region" aria-label="Primitive color ramps" tabIndex={0}>
                {Object.entries(theme.ramps).map(([name, ramp]) => <div className="ramp-row" key={name}><strong>{name}</strong><div>{RAMP_STEPS.map((step) => <span className="ramp-cell" key={step} title={`${name} ${step}: ${ramp[step]}`}><span className="ramp-swatch" style={{ background: ramp[step] }} /><span className="ramp-step">{step}</span></span>)}</div></div>)}
              </div>
            </section>
            <section className="system-section" aria-labelledby="contrast-title">
              <div className="section-heading"><div><p className="eyebrow">Pair audit</p><h2 id="contrast-title">Contrast is checked in context.</h2></div><div className="pair-audit-summary"><p>{theme.unresolvedViolations.length ? `${theme.unresolvedViolations.length} role pairs need attention.` : isContrastRepaired ? "All tested role pairs meet their stated threshold. Handoff values updated." : "All tested role pairs meet their stated threshold."}</p>{baseTheme.unresolvedViolations.length > 0 && <Button variant="outline" aria-pressed={isContrastRepaired} onClick={isContrastRepaired ? undoContrastRepair : repairContrast}>{isContrastRepaired ? <UndoArrowIcon data-icon="inline-start" aria-hidden="true"/> : <SparkIcon data-icon="inline-start"/>}{isContrastRepaired ? "Undo fixes" : `Fix ${theme.unresolvedViolations.length} pair${theme.unresolvedViolations.length === 1 ? "" : "s"}`}</Button>}</div></div>
              <div className="contrast-grid">
                {(["light", "dark"] as const).map((mode) => <div className="contrast-panel" key={mode}><h3>{mode} mode</h3>{theme.contrast[mode].map((result) => <div className="contrast-row" key={result.id}><span className="contrast-sample" style={{ color: result.foreground, background: result.background }}>Aa</span><span><strong>{result.foregroundRole}</strong><small>on {result.backgroundRole}</small></span><Badge variant={result.passes ? "success" : "destructive"}>{result.passes ? <CheckIcon/> : <AlertIcon/>}{result.ratio}:1</Badge></div>)}</div>)}
              </div>
            </section>
            <section className="system-section export-section" aria-labelledby="export-title">
              <div className="section-heading"><div><p className="eyebrow">Handoff</p><h2 id="export-title">Export without translation work.</h2></div></div>
              <div className="export-toolbar"><Field><FieldLabel htmlFor="export-format">Format</FieldLabel><Select value={exportFormat} onValueChange={(value) => setExportFormat(value as ExportFormat)}><SelectTrigger id="export-format"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="css">CSS variables (OKLCH)</SelectItem><SelectItem value="css-hex">CSS variables (Hex)</SelectItem><SelectItem value="tailwind">Tailwind v4</SelectItem><SelectItem value="dtcg">DTCG JSON</SelectItem><SelectItem value="json">Plain JSON</SelectItem><SelectItem value="svg">SVG palette</SelectItem></SelectContent></Select></Field><Button variant="outline" data-copy-state={copyConfirmation === "export" ? "copied" : "idle"} onClick={copyExport}>{copyConfirmation === "export" ? <CheckIcon data-icon="inline-start"/> : <CopyIcon data-icon="inline-start"/>}{copyConfirmation === "export" ? "Copied" : "Copy"}</Button><Button onClick={() => download(`clove-colors.${exportFileExtension(exportFormat)}`, exportText, exportFormat === "svg" ? "image/svg+xml" : "text/plain")}><DownloadIcon data-icon="inline-start"/>Download</Button><Button variant="outline" onClick={downloadPalettePng}><DownloadIcon data-icon="inline-start"/>PNG</Button></div>
              <pre className="code-preview" aria-label="Export preview" tabIndex={0}><code>{exportText}</code></pre>
            </section>
          </div>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{state.announcement}</p>
    </section>
  );
}
