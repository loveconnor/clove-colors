import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE_RECIPE } from "./defaults";
import {
  createSavedPalette,
  nextPaletteName,
  readPalettePreviewEnabled,
  readCurrentPalette,
  readSavedPalettes,
  renameSavedPalette,
  writeCurrentPalette,
  writePalettePreviewEnabled,
  writeSavedPalettes,
} from "./storage";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("local palette storage", () => {
  it("round-trips the current palette and rejects malformed data", () => {
    const storage = memoryStorage();
    expect(writeCurrentPalette(storage, DEFAULT_PALETTE_RECIPE)).toBe(true);
    expect(readCurrentPalette(storage)).toEqual(DEFAULT_PALETTE_RECIPE);
    storage.setItem("clove-colors:current-palette:v1", "not-json");
    expect(readCurrentPalette(storage)).toBeUndefined();
  });

  it("creates distinct automatic names and permits a bounded rename", () => {
    const first = createSavedPalette(DEFAULT_PALETTE_RECIPE, [], "one", "2026-07-21T12:00:00.000Z");
    const second = createSavedPalette(DEFAULT_PALETTE_RECIPE, [first], "two", "2026-07-21T12:01:00.000Z");
    expect(first.name).toBe("Gold & Emerald");
    expect(second.name).toBe("Gold & Emerald 2");
    expect(nextPaletteName(DEFAULT_PALETTE_RECIPE, [{ ...first, name: "Brand launch" }, second])).toBe("Gold & Emerald");
    expect(renameSavedPalette(first, "  Product dark  ", "2026-07-21T12:02:00.000Z")?.name).toBe("Product dark");
    expect(renameSavedPalette(first, "   ", "2026-07-21T12:02:00.000Z")).toBeUndefined();
  });

  it("round-trips a validated saved-palette collection", () => {
    const storage = memoryStorage();
    const palette = createSavedPalette(DEFAULT_PALETTE_RECIPE, [], "one", "2026-07-21T12:00:00.000Z");
    expect(writeSavedPalettes(storage, [palette])).toBe(true);
    expect(readSavedPalettes(storage)).toEqual([palette]);
  });

  it("round-trips the palette preview preference", () => {
    const storage = memoryStorage();
    expect(readPalettePreviewEnabled(storage)).toBe(false);
    expect(writePalettePreviewEnabled(storage, true)).toBe(true);
    expect(readPalettePreviewEnabled(storage)).toBe(true);
    expect(writePalettePreviewEnabled(storage, false)).toBe(true);
    expect(readPalettePreviewEnabled(storage)).toBe(false);
  });
});
