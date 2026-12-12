import { wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { curatedPalettes } from "../palettes";
import { DEFAULT_PALETTE_RECIPE } from "./defaults";
import { createThemePreviewVariables } from "./theme-preview";

describe("site theme preview", () => {
  it("uses the palette for branding, labels, fields and prominent actions", () => {
    const variables = createThemePreviewVariables(DEFAULT_PALETTE_RECIPE);
    const [navy, teal, , gold] = DEFAULT_PALETTE_RECIPE.colors;
    expect(variables["--ink"]).toBe(navy);
    expect(variables["--signal"]).toBe(teal);
    expect(variables["--brand-4"]).toBe(gold);
    expect(variables["--paper-raised"]).not.toBe("#FFFFFF");
    expect(variables["--paper-raised"]).not.toBe(variables["--paper"]);
    expect(variables["--on-swatch-172A3A"]).toBe(variables["--paper-raised"]);
    expect(variables["--on-swatch-F3B61F"]).toBe(navy);
  });

  it("keeps the interface readable across curated, pastel, dark and midtone palettes", () => {
    const palettes = [
      ...curatedPalettes.map(p => p.recipe.colors),
      ["#FFFFFF", "#FFFEFC", "#FBF3F5"],
      ["#111111", "#000000", "#090909"],
      ["#757575", "#767676", "#777777"],
      ["#00FF00", "#FF0000", "#FFFF00"],
    ];
    for (const colors of palettes) {
      const v = createThemePreviewVariables({ ...DEFAULT_PALETTE_RECIPE, colors });
      for (const role of ["ink", "ink-muted", "signal", "signal-hover", "danger", "success"]) {
        for (const background of ["paper", "paper-raised"]) {
          expect(wcagContrast(v[`--${role}`], v[`--${background}`]), role).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(wcagContrast(v["--ink"], v["--signal-soft"])).toBeGreaterThanOrEqual(4.5);
      for (const role of ["code-key", "code-string", "code-number"]) {
        expect(wcagContrast(v[`--${role}`], v["--paper-raised"])).toBeGreaterThanOrEqual(4.5);
      }
      for (const hex of colors) {
        expect(wcagContrast(v[`--on-swatch-${hex.slice(1)}`], hex), hex).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
