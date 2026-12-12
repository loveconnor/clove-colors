"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { swatchLabelColor } from "@/lib/color/theme-preview";
import { buildTheme, createPaletteRecipe, parseColor, regeneratePalette, repairThemeContrast, suggestRoleAssignments } from "@/lib/color/engine";
import { exportSvg, exportTheme } from "@/lib/color/exports";
import { encodeRecipe } from "@/lib/color/share";
import { CURRENT_PALETTE_STORAGE_KEY, readCurrentPalette, writeCurrentPalette } from "@/lib/color/storage";
import { HARMONIES, RAMP_STEPS, type ExportFormat, type PaletteRecipeV1, type RoleAssignments, type SavedPaletteV1 } from "@/lib/color/types";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, ChevronDownIcon, CopyIcon, DownloadIcon, FileCodeIcon, FileImageIcon, ForwardIcon, KeyboardIcon, LockIcon, MinusIcon, MoreIcon, PlusIcon, RedoIcon, RemoveIcon, ShuffleIcon, SparkIcon, UndoIcon, UnlockIcon } from "./icons";
import { SavedPalettes } from "./saved-palettes";
import { ContrastPanel } from "./contrast-panel";
import { Pager, usePagination, useViewport } from "./pagination";
import { PagedSnippet } from "./snippet";
import { PaletteStrip } from "./palette-strip";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Group, GroupItem, GroupSeparator } from "./ui/group";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Kbd } from "./ui/kbd";
import { Menu, MenuTrigger, MenuPopup, MenuItem } from "./ui/menu";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./ui/popover";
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

const harmonyItems = Object.fromEntries(
  HARMONIES.map((harmony) => [harmony, harmony.replace("-", " ").replace(/^./, (letter) => letter.toUpperCase())]),
) as Record<PaletteRecipeV1["harmony"], string>;

const exportFormatItems: Record<ExportFormat, string> = {
  css: "CSS variables (OKLCH)",
  "css-hex": "CSS variables (Hex)",
  tailwind: "Tailwind v4",
  dtcg: "DTCG JSON",
  json: "Plain JSON",
  svg: "SVG primary ramp",
};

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
  const { width, height } = useViewport();
  const mobile = width <= 740;

  const [darkPairs, setDarkPairs] = useState(false);
  const shouldPreferInitialRecipe = preferInitialRecipe || Boolean(initialError);
  const [state, dispatch] = useReducer(reducer, { recipe: initialRecipe, assignments: suggestRoleAssignments(initialRecipe.colors), past: [], future: [], view: "palette", announcement: shouldPreferInitialRecipe && !initialError ? "Shared palette loaded." : "", error: initialError });
  const [isContrastRepaired, setIsContrastRepaired] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("css");
  const [copyConfirmation, setCopyConfirmation] = useState<string>();
  const copyConfirmationTimer = useRef<number | undefined>(undefined);
  const [storageReady, setStorageReady] = useState(shouldPreferInitialRecipe);
  const baseTheme = useMemo(() => buildTheme(state.recipe.colors, state.assignments), [state.recipe.colors, state.assignments]);
  const theme = useMemo(() => isContrastRepaired ? repairThemeContrast(baseTheme) : baseTheme, [baseTheme, isContrastRepaired]);
  const exportText = useMemo(() => exportTheme(theme, exportFormat), [theme, exportFormat]);
  const fileName = `clove-colors.${exportFileExtension(exportFormat)}`;
  // Reserve room for the toolbar, role assignments, section heading and pager.
  const rampRows = Math.max(2, Math.floor((height - (mobile ? 495 : 390)) / (mobile ? 84 : 59)));
  const ramps = usePagination(Object.keys(theme.ramps).length, rampRows);
  const pairRows = Math.max(1, Math.floor((height - (mobile ? 565 : 485)) / (mobile ? 66 : 60)));
  const pairs = usePagination(theme.contrast.light.length, pairRows);
  const swatches = usePagination(state.recipe.colors.length, mobile ? Math.max(3, Math.floor((height - 356) / 52)) : 10);
  const contrastResults = [...theme.contrast.light, ...theme.contrast.dark];
  const contrastPassCount = contrastResults.filter((result) => result.passes).length;
  const contrastTotal = contrastResults.length;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { primary, secondary, accent, neutral } = state.assignments;
  const roleIndexes = [primary, secondary, accent, neutral].join("");
  const allLocked = state.recipe.locked.every(Boolean);
  const changeView = (view: View) => {
    dispatch({ type: "view", view });
    titleRef.current?.focus();
  };
  const colorItems = useMemo(() => state.recipe.colors.map((color, index) => ({ value: String(index), label: color, leadingIcon: <span className="color-chip" style={{ background: color }} /> })), [state.recipe.colors]);

  const randomize = useCallback(() => {
    if (state.recipe.locked.every(Boolean)) return;
    const recipe = regeneratePalette(state.recipe, freshRecipeSeed());
    dispatch({ type: "commit", recipe, assignments: suggestRoleAssignments(recipe.colors), announcement: "Unlocked colors regenerated." });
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
      if (target.closest('input, textarea, select, button, [role="menu"], [role="dialog"], [role="listbox"]') || target.isContentEditable) return;
      if (event.code === "Space" && state.view === "palette" && !event.defaultPrevented) {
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
  }, [randomize, state.view]);

  const commit = (recipe: PaletteRecipeV1, message: string, assignments?: RoleAssignments) => dispatch({ type: "commit", recipe, assignments, announcement: message });
  const changeHarmony = (harmony: PaletteRecipeV1["harmony"]) => {
    const lockedColors = state.recipe.colors.flatMap((color, index) => state.recipe.locked[index] ? [{ index, color }] : []);
    const recipe = createPaletteRecipe(state.recipe.colors.length, harmony, freshRecipeSeed(), lockedColors);
    commit(recipe, `${harmony} harmony applied.`, suggestRoleAssignments(recipe.colors));
  };
  const toggleLock = (index: number) => commit({ ...state.recipe, locked: state.recipe.locked.map((value, item) => item === index ? !value : value) }, state.recipe.locked[index] ? `Color ${index + 1} unlocked.` : `Color ${index + 1} locked.`);
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.recipe.colors.length) return;
    const colors = [...state.recipe.colors];
    const locked = [...state.recipe.locked];
    swatches.reveal(target);
    [colors[index], colors[target]] = [colors[target], colors[index]];
    [locked[index], locked[target]] = [locked[target], locked[index]];
    commit(
      { ...state.recipe, colors, locked },
      `Color ${index + 1} moved to position ${target + 1}.`,
      remapAssignmentsAfterMove(state.assignments, index, target),
    );
  };
  const editColor = (index: number, input: string) => {
    try {
      const color = parseColor(input).hex;
      if (color === state.recipe.colors[index]) {
        dispatch({ type: "error", message: undefined });
        return;
      }
      commit({ ...state.recipe, colors: state.recipe.colors.map((value, item) => item === index ? color : value) }, `Color ${index + 1} changed to ${color}.`);
    } catch (error) {
      dispatch({ type: "error", message: error instanceof Error ? error.message : "That color is not valid." });
    }
  };
  const addColor = () => {
    if (state.recipe.colors.length >= 10) return;
    const existingColors = state.recipe.colors.map((color, index) => ({ index, color }));
    const generated = createPaletteRecipe(state.recipe.colors.length + 1, state.recipe.harmony, freshRecipeSeed(), existingColors);
    swatches.reveal(state.recipe.colors.length);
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
  const copyColor = async (color: string, index: number | string) => {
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
    swatches.reveal(0);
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
      <header className="workbench-toolbar">
        <div className="workbench-heading">
          <h1 id="workbench-title" ref={titleRef} tabIndex={-1}>
            {state.view === "palette" ? "Palette generator" : "Color system"}
          </h1>
          <p className={allLocked ? "lock-hint" : undefined}>{state.view === "system"
            ? "Assign colors to roles, check contrast and export your theme."
            : allLocked
              ? "All colors are locked. Unlock a color to generate a replacement."
              : "Lock the colors you like and generate the rest. Select a hex value to edit it."}</p>
        </div>
        {state.view === "palette" ? (
          <Button className="generate-button" size="lg" disabled={allLocked} onClick={randomize}>
            <ShuffleIcon/>Generate <Kbd>Space</Kbd>
          </Button>
        ) : (
          <div className="system-actions">
            <Button variant="outline" onClick={() => changeView("palette")}><ArrowLeftIcon/>Back to palette</Button>
            <Button render={<Link href={`/visualize?${encodeRecipe(state.recipe)}&roles=${roleIndexes}&fix=${Number(isContrastRepaired)}`} />}>Open visualizer <ForwardIcon/></Button>
          </div>
        )}
      </header>

      {state.error && (
        <div className="notice notice--error" role="alert">
          <AlertIcon/><span>{state.error}</span>
          {state.error === initialError
            ? <Button variant="outline" size="sm" onClick={reset}>Clear link</Button>
            : <Button variant="outline" size="sm" onClick={() => dispatch({ type: "error", message: undefined })}>Dismiss</Button>}
        </div>
      )}

      {state.view === "palette" ? (
        <div className="palette-workspace">
          <div className="generator-controls" role="group" aria-label="Palette controls">
            <Field className="harmony-field">
              <FieldLabel className="sr-only" htmlFor="harmony-select">Harmony</FieldLabel>
              <Select items={harmonyItems} value={state.recipe.harmony} onValueChange={(value) => { if (value) changeHarmony(value as PaletteRecipeV1["harmony"]); }}>
                <SelectTrigger id="harmony-select"><span className="select-prefix" aria-hidden="true">Harmony</span><SelectValue /></SelectTrigger>
                <SelectContent>{HARMONIES.map((harmony) => <SelectItem value={harmony} key={harmony}>{harmonyItems[harmony]}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Group className="control-cluster" aria-label={`${state.recipe.colors.length} colors`}>
              <GroupItem render={<Button variant="ghost" size="icon" onClick={removeColor} disabled={state.recipe.colors.length <= 3} aria-label="Remove last color" />}><MinusIcon/></GroupItem>
              <GroupSeparator />
              <GroupItem render={<output className="control-cluster__count" />}>{state.recipe.colors.length} colors</GroupItem>
              <GroupSeparator />
              <GroupItem render={<Button variant="ghost" size="icon" onClick={addColor} disabled={state.recipe.colors.length >= 10} aria-label="Add color" />}><PlusIcon/></GroupItem>
            </Group>
            <Group className="control-cluster history-controls" aria-label="Palette history">
              <GroupItem render={<Button variant="ghost" size="icon" onClick={() => dispatch({ type: "undo" })} disabled={!state.past.length} aria-label="Undo" />}><UndoIcon/></GroupItem>
              <GroupSeparator />
              <GroupItem render={<Button variant="ghost" size="icon" onClick={() => dispatch({ type: "redo" })} disabled={!state.future.length} aria-label="Redo" />}><RedoIcon/></GroupItem>
            </Group>
            <SavedPalettes
              recipe={state.recipe}
              onLoad={loadSavedPalette}
              onAnnounce={(message) => dispatch({ type: "announce", message })}
              libraryPrefix={(
                <Popover>
                  <PopoverTrigger render={<Button className="shortcut-toggle" variant="ghost" aria-label="Shortcuts" />}><KeyboardIcon/><span>Shortcuts</span></PopoverTrigger>
                  <PopoverContent className="shortcut-popover" align="start">
                    <PopoverTitle>Keyboard shortcuts</PopoverTitle>
                    <dl className="shortcut-list">
                      <div><dt>Regenerate unlocked colors</dt><dd><Kbd>Space</Kbd></dd></div>
                      <div><dt>Undo</dt><dd><Kbd>⌘</Kbd><Kbd>Z</Kbd></dd></div>
                      <div><dt>Redo</dt><dd><Kbd>⇧</Kbd><Kbd>⌘</Kbd><Kbd>Z</Kbd></dd></div>
                    </dl>
                    <p className="shortcut-hint">On Windows and Linux, use Ctrl in place of ⌘.</p>
                  </PopoverContent>
                </Popover>
              )}
            />
          </div>
          <div className="swatch-workspace" data-count={state.recipe.colors.length}>
            {state.recipe.colors.map((color, index) => {
              const textColor = swatchLabelColor(color);
              const { r, g, b } = parseColor(color).rgb;
              return (
                <article hidden={index < swatches.start || index >= swatches.end} className="workbench-swatch" data-locked={state.recipe.locked[index] ? "" : undefined} style={{ background: color, color: textColor }} key={index}>
                  <div className="swatch-top">
                    <Button title={state.recipe.locked[index] ? "Unlock color" : "Lock color"} className="swatch-lock" variant="ghost" size="icon" onClick={() => toggleLock(index)} aria-label={`${state.recipe.locked[index] ? "Unlock" : "Lock"} ${color}`}>{state.recipe.locked[index] ? <LockIcon/> : <UnlockIcon/>}</Button>
                    <div className="swatch-actions" role="group" aria-label={`Actions for ${color}`}>
                      <Button variant="ghost" size="icon" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${color} left`}><ArrowLeftIcon/></Button>
                      <Button variant="ghost" size="icon" onClick={() => move(index, 1)} disabled={index === state.recipe.colors.length - 1} aria-label={`Move ${color} right`}><ArrowRightIcon/></Button>
                      <Button variant="ghost" size="icon" onClick={() => removeColorAt(index)} disabled={state.recipe.colors.length <= 3} aria-label={`Remove ${color}`}><RemoveIcon/></Button>
                    </div>
                    <Menu>
                      <MenuTrigger render={<Button className="swatch-more" variant="ghost" size="icon" aria-label={`More options for ${color}`} />}>
                        <MoreIcon/>
                      </MenuTrigger>
                      <MenuPopup align="end" className="swatch-menu">
                        <MenuItem onClick={() => move(index, -1)} disabled={index === 0}>Move earlier</MenuItem>
                        <MenuItem onClick={() => move(index, 1)} disabled={index === state.recipe.colors.length - 1}>Move later</MenuItem>
                        <MenuItem variant="destructive" onClick={() => removeColorAt(index)} disabled={state.recipe.colors.length <= 3}>Remove color</MenuItem>
                      </MenuPopup>
                    </Menu>
                  </div>
                  <div className="swatch-value">
                    <label className="sr-only" htmlFor={`color-${index}`}>Color {index + 1}</label>
                    <Input
                      id={`color-${index}`}
                      defaultValue={color}
                      key={color}
                      spellCheck={false}
                      onFocus={(event) => event.currentTarget.select()}
                      onBlur={(event) => {
                        editColor(index, event.currentTarget.value);
                        event.currentTarget.value = color;
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") event.currentTarget.value = color;
                        if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
                      }}
                    />
                    <span className="swatch-rgb">RGB {r} {g} {b}</span>
                    <Button title="Copy hex" className="copy-control" variant="ghost" size="icon" aria-label={`Copy ${color}`} data-copy-state={copyConfirmation === `color-${index}` ? "copied" : "idle"} onClick={() => copyColor(color, index)}>{copyConfirmation === `color-${index}` ? <CheckIcon/> : <CopyIcon/>}</Button>
                  </div>
                </article>
              );
            })}
          </div>
          <Pager label="colors" {...swatches}/>
          <div className="next-step-bar">
            <div className="ramp-thumbnail" aria-hidden="true">
              {[theme.ramps.primary, theme.ramps.secondary, theme.ramps.accent, theme.ramps.neutral].map((ramp, row) => (
                <div key={row}>{RAMP_STEPS.slice(1, -1).map(step => <i key={step} style={{ background: ramp[step] }} />)}</div>
              ))}
            </div>
            <div>
              <h2>Color system</h2>
              <p>Review shades, check contrast and export light and dark themes.</p>
            </div>
            <Button variant="outline" onClick={() => changeView("system")}>View color system <ForwardIcon/></Button>
          </div>
        </div>
      ) : (
        <Tabs className="system-workspace" defaultValue="ramps">
          <section className="system-inspector" aria-label="Role assignments">

            {(Object.keys(state.assignments) as Array<keyof RoleAssignments>).map((role) => (
              <Field key={role}>
                <FieldLabel htmlFor={`role-${role}`}>{role}</FieldLabel>
                <Select items={colorItems} value={String(state.assignments[role])} onValueChange={(selected) => { if (selected === null) return; dispatch({ type: "assignments", assignments: { ...state.assignments, [role]: Number(selected) } }); setIsContrastRepaired(false); }}>
                  <SelectTrigger id={`role-${role}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{state.recipe.colors.map((color, index) => <SelectItem value={String(index)} key={`${role}-${index}`} leadingIcon={<span className="color-chip" style={{ background: color }} />}>{color}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
            ))}
          </section>
          <TabsList variant="underline" className="system-tabs" aria-label="System sections">
            <TabsTrigger value="ramps">Ramps</TabsTrigger>
            <TabsTrigger value="contrast">Contrast <span>{contrastPassCount}/{contrastTotal}</span></TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
          </TabsList>
          <TabsContent className="system-section" value="ramps">
            <div className="section-heading">
              <h2>Color ramps</h2>
              <p>Select a shade to copy its hex value.</p>
            </div>
            <div className="ramp-table">
              {Object.entries(theme.ramps).slice(ramps.start, ramps.end).map(([name, ramp]) => (
                <div className="ramp-row" key={name}>
                  <strong>{name}</strong>
                  <div>
                    {RAMP_STEPS.map(step => (
                      <button
                        type="button"
                        className="ramp-cell"
                        key={step}
                        aria-label={`Copy ${name} ${step}, ${ramp[step]}`}
                        onClick={() => copyColor(ramp[step], `${name}-${step}`)}
                      >
                        <span className="ramp-swatch" style={{ background: ramp[step], color: swatchLabelColor(ramp[step]) }}>
                          {copyConfirmation === `color-${name}-${step}` && <CheckIcon/>}
                          <span aria-hidden="true" className="shade-label">{ramp[step]}</span>
                        </span>
                        <span className="ramp-step">{step}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Pager label="ramps" {...ramps}/>
          </TabsContent>
          <TabsContent className="system-section" value="contrast">
            <div className="section-heading">
              <h2>Contrast checks</h2>
              {width < 850 && <Button variant="outline" size="sm" onClick={() => setDarkPairs(!darkPairs)}>
                {darkPairs ? "Show light" : "Show dark"}
              </Button>}
              <div className="pair-audit-summary">
                <p>{theme.unresolvedViolations.length
                  ? `${theme.unresolvedViolations.length} role pairs need attention.`
                  : isContrastRepaired ? "All tested pairs pass. Export values updated." : "All tested pairs pass."}</p>
                {baseTheme.unresolvedViolations.length > 0 && (
                  <Button variant="outline" aria-pressed={isContrastRepaired} onClick={isContrastRepaired ? undoContrastRepair : repairContrast}>
                    {isContrastRepaired ? <UndoIcon/> : <SparkIcon/>}
                    {isContrastRepaired ? "Undo fixes" : `Fix ${theme.unresolvedViolations.length} pair${theme.unresolvedViolations.length === 1 ? "" : "s"}`}
                  </Button>
                )}
              </div>
            </div>
            <div className="contrast-grid">
              {(["light", "dark"] as const).filter(mode => width >= 850 || mode === (darkPairs ? "dark" : "light")).map(mode => (
                <ContrastPanel start={pairs.start} end={pairs.end} key={mode} mode={mode} results={theme.contrast[mode]} />
              ))}
            </div>
            <Pager label="contrast checks" {...pairs}/>
          </TabsContent>
          <TabsContent className="system-section export-section" value="export">
            <div className="export-toolbar">
              <h2>Export theme</h2>
              <Field>
                <FieldLabel htmlFor="export-format">Format</FieldLabel>
                <Select items={exportFormatItems} value={exportFormat} onValueChange={value => { if (value) { setExportFormat(value as ExportFormat); setCopyConfirmation(undefined); } }}>
                  <SelectTrigger id="export-format"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(exportFormatItems) as ExportFormat[]).map(format => (
                      <SelectItem value={format} key={format}>{exportFormatItems[format]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="export-actions">
                <Button variant="outline" onClick={copyExport}>
                  {copyConfirmation === "export" ? <CheckIcon/> : <CopyIcon/>}
                  {copyConfirmation === "export" ? "Copied" : "Copy"}
                </Button>
                <Button onClick={() => download(fileName, exportText, exportFormat === "svg" ? "image/svg+xml" : "text/plain")}>
                  <DownloadIcon/>Download
                </Button>
              </div>
              <div className="export-image">
                <PaletteStrip colors={state.recipe.colors}/>
                <div>Palette image<small>3840 × 2160 px</small></div>
                <Button variant="outline" onClick={downloadPalettePng}><DownloadIcon/>PNG</Button>
              </div>
            </div>
            <div className="export-preview code-example">
              <details>
                <summary>
                  <span>{exportFormat === "svg" ? <FileImageIcon/> : <FileCodeIcon/>}{fileName}</span>
                  <span><span className="expand-label">Full preview</span><span className="collapse-label">Collapse</span><ChevronDownIcon/></span>
                </summary>
                <PagedSnippet key={exportFormat} code={exportText} />
              </details>
              <PagedSnippet code={exportText.slice(0, 640)} excerpt/>
            </div>
          </TabsContent>
        </Tabs>
      )}
      <p className="sr-only" aria-live="polite">{state.announcement}</p>
    </section>
  );
}
