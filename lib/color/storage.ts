import { parseColor } from "./engine";
import { paletteRecipeV1Schema, savedPaletteCollectionV1Schema } from "./schemas";
import type { PaletteRecipeV1, SavedPaletteV1 } from "./types";

export const CURRENT_PALETTE_STORAGE_KEY = "clove-colors:current-palette:v1";
export const SAVED_PALETTES_STORAGE_KEY = "clove-colors:saved-palettes:v1";
export const PALETTE_PREVIEW_STORAGE_KEY = "clove-colors:palette-preview:v1";
export const CURRENT_PALETTE_CHANGED_EVENT = "clove-colors:current-palette-change";
export const MAX_SAVED_PALETTES = 50;

type BrowserStorage = Pick<Storage, "getItem" | "setItem">;

function readJson(storage: BrowserStorage, key: string): unknown {
  try {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) : undefined;
  } catch {
    return undefined;
  }
}

export function readCurrentPalette(storage: BrowserStorage): PaletteRecipeV1 | undefined {
  const parsed = paletteRecipeV1Schema.safeParse(readJson(storage, CURRENT_PALETTE_STORAGE_KEY));
  return parsed.success ? parsed.data : undefined;
}

export function writeCurrentPalette(storage: BrowserStorage, recipe: PaletteRecipeV1): boolean {
  const parsed = paletteRecipeV1Schema.safeParse(recipe);
  if (!parsed.success) return false;
  try {
    storage.setItem(CURRENT_PALETTE_STORAGE_KEY, JSON.stringify(parsed.data));
    if (typeof window !== "undefined" && storage === window.localStorage) {
      window.dispatchEvent(new CustomEvent(CURRENT_PALETTE_CHANGED_EVENT, { detail: parsed.data }));
    }
    return true;
  } catch {
    return false;
  }
}

export function readPalettePreviewEnabled(storage: BrowserStorage): boolean {
  try {
    return storage.getItem(PALETTE_PREVIEW_STORAGE_KEY) === "enabled";
  } catch {
    return false;
  }
}

export function writePalettePreviewEnabled(storage: BrowserStorage, isEnabled: boolean): boolean {
  try {
    storage.setItem(PALETTE_PREVIEW_STORAGE_KEY, isEnabled ? "enabled" : "disabled");
    return true;
  } catch {
    return false;
  }
}

export function readSavedPalettes(storage: BrowserStorage): SavedPaletteV1[] {
  const parsed = savedPaletteCollectionV1Schema.safeParse(readJson(storage, SAVED_PALETTES_STORAGE_KEY));
  return parsed.success ? parsed.data.palettes : [];
}

export function writeSavedPalettes(storage: BrowserStorage, palettes: SavedPaletteV1[]): boolean {
  const parsed = savedPaletteCollectionV1Schema.safeParse({ version: 1, palettes });
  if (!parsed.success) return false;
  try {
    storage.setItem(SAVED_PALETTES_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

const HUE_NAMES = [
  "Crimson", "Coral", "Amber", "Gold", "Lime", "Emerald",
  "Teal", "Cyan", "Azure", "Indigo", "Violet", "Magenta", "Rose",
] as const;

function hueName(hue: number) {
  const boundaries = [15, 45, 70, 100, 145, 175, 200, 225, 255, 285, 320, 345];
  const index = boundaries.findIndex((boundary) => hue < boundary);
  return HUE_NAMES[index === -1 ? HUE_NAMES.length - 1 : index];
}

function descriptivePaletteName(recipe: PaletteRecipeV1) {
  const colors = recipe.colors.map(parseColor);
  const chromatic = colors
    .filter((color) => color.oklch.c >= 0.055)
    .sort((first, second) => second.oklch.c - first.oklch.c);
  const names = [...new Set(chromatic.map((color) => hueName(color.oklch.h)))];
  if (names.length >= 2) return `${names[0]} & ${names[1]}`;
  if (names.length === 1) return `${names[0]} & Slate`;
  const averageLightness = colors.reduce((total, color) => total + color.oklch.l, 0) / colors.length;
  if (averageLightness < 0.4) return "Ink & Slate";
  if (averageLightness > 0.75) return "Mist & Stone";
  return "Slate & Stone";
}

export function nextPaletteName(recipe: PaletteRecipeV1, palettes: SavedPaletteV1[]): string {
  const baseName = descriptivePaletteName(recipe);
  const usedNames = new Set(palettes.map((palette) => palette.name.toLocaleLowerCase()));
  if (!usedNames.has(baseName.toLocaleLowerCase())) return baseName;
  let suffix = 2;
  while (usedNames.has(`${baseName} ${suffix}`.toLocaleLowerCase())) suffix += 1;
  return `${baseName} ${suffix}`;
}

export function createSavedPalette(
  recipe: PaletteRecipeV1,
  palettes: SavedPaletteV1[],
  id: string,
  timestamp: string,
): SavedPaletteV1 {
  const sequence = palettes.reduce((highest, palette) => Math.max(highest, palette.sequence), 0) + 1;
  return {
    version: 1,
    id,
    sequence,
    name: nextPaletteName(recipe, palettes),
    recipe,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function renameSavedPalette(palette: SavedPaletteV1, name: string, timestamp: string): SavedPaletteV1 | undefined {
  const normalizedName = name.trim();
  if (!normalizedName || normalizedName.length > 60) return undefined;
  return { ...palette, name: normalizedName, updatedAt: timestamp };
}
