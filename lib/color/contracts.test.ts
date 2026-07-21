import { describe, expect, it } from "vitest";
import { buildTheme, createPaletteRecipe, generateRamp, parseColor } from "./engine";
import { exportCss, exportCssHex, exportDtcg, exportTailwind, exportTheme } from "./exports";
import { curatedPaletteSchema, paletteRecipeV1Schema } from "./schemas";
import { curatedPalettes } from "../palettes";

describe("bounded contracts", () => {
  it("validates all 24 owned curated records with unique slugs", () => {
    expect(curatedPalettes).toHaveLength(24);
    expect(new Set(curatedPalettes.map((palette) => palette.slug)).size).toBe(24);
    curatedPalettes.forEach((palette) => expect(curatedPaletteSchema.safeParse(palette).success).toBe(true));
  });

  it("keeps the source swatch as a ramp anchor", () => {
    const anchor = "#7C3AED";
    expect(Object.values(generateRamp(anchor))).toContain(anchor);
  });

  it("keeps every generated color in sRGB across bounded randomized inputs", () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const count = 3 + (seed % 8);
      const recipe = createPaletteRecipe(count, seed % 2 ? "triadic" : "monochromatic", seed * 7919);
      expect(paletteRecipeV1Schema.safeParse(recipe).success).toBe(true);
      recipe.colors.forEach((color) => expect(parseColor(color).inSrgb).toBe(true));
    }
  });

  it("exports stable CSS, Tailwind, DTCG, and JSON contract markers", () => {
    const theme = buildTheme(["#194D75", "#E07A45", "#F2C14E", "#202A25"]);
    const css = exportCss(theme);
    expect(css).toContain("--clove-primary-50: oklch(");
    expect(css).not.toMatch(/--clove-[^:]+: #[0-9A-F]{6};/);
    expect(css.match(/--clove-primary-50:/g)).toHaveLength(1);
    const hexCss = exportCssHex(theme);
    expect(hexCss).toContain("--clove-primary-50: #");
    expect(hexCss).not.toContain("oklch(");
    expect(hexCss.match(/--clove-primary-50:/g)).toHaveLength(1);
    expect(exportTailwind(theme)).toContain("@theme {");
    expect(JSON.parse(exportDtcg(theme)).$schema).toContain("2025.10");
    expect(JSON.parse(exportTheme(theme, "json")).schemaVersion).toBe(1);
  });
});
