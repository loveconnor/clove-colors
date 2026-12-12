import { describe, expect, it } from "vitest";
import { analyzePaletteQuality, bestTextColor, buildTheme, checkContrast, createPaletteRecipe, parseColor, regeneratePalette, repairThemeContrast } from "./engine";
import { decodeRecipe, encodeRecipe } from "./share";
import { exportDtcg, exportSvg } from "./exports";

describe("color engine", () => {
  it("generates deterministically", () => {
    expect(createPaletteRecipe(5, "triadic", 42)).toEqual(createPaletteRecipe(5, "triadic", 42));
  });

  it("preserves locked colors during regeneration", () => {
    const recipe = createPaletteRecipe(5, "free", 1, [{ index: 2, color: "#ff0000" }]);
    const next = regeneratePalette(recipe, 2);
    expect(next.colors[2]).toBe("#FF0000");
    expect(next.colors[0]).not.toBe(recipe.colors[0]);
  });

  it("rejects flat and uniformly loud generated palettes", () => {
    for (const harmony of ["free", "monochromatic", "analogous", "complementary", "split-complementary", "triadic", "tetradic"] as const) {
      for (let seed = 0; seed < 30; seed += 1) {
        const quality = analyzePaletteQuality(createPaletteRecipe(5, harmony, seed).colors);
        expect(quality.lightnessRange, `${harmony} seed ${seed}`).toBeGreaterThan(0.6);
        expect(quality.minimumDistance, `${harmony} seed ${seed}`).toBeGreaterThan(0.07);
        expect(quality.nearNeutralCount, `${harmony} seed ${seed}`).toBeGreaterThanOrEqual(1);
        expect(quality.vividShare, `${harmony} seed ${seed}`).toBeLessThanOrEqual(0.6);
      }
    }
  });

  it("maps display colors into sRGB", () => {
    const color = parseColor("oklch(70% 0.4 40)");
    expect(color.hex).toMatch(/^#[0-9A-F]{6}$/);
    expect(color.oklch.l).toBeGreaterThan(0);
  });

  it("reports known black and white contrast", () => {
    expect(checkContrast("#000", "#fff").ratio).toBe(21);
  });

  it.each([
    ["#7692e4", 3], ["#7670aa", 4.5], ["#7709e9", 7],
  ] as const)("keeps %s on white below the %s cutoff before and after formatting", (color, threshold) => {
    const result = checkContrast(color, "#fff", threshold);
    expect(result.passes).toBe(false);
    expect(result.ratio).toBeLessThan(threshold);
  });

  it("keeps swatch labels legible in the generator and image exports", () => {
    const foreground = bestTextColor("#777");
    expect(checkContrast(foreground, "#777").passes).toBe(true);
    expect(exportSvg(["#777"])).toContain(`fill="${foreground}" font-family`);
  });

  it("creates ordered ramps and semantic modes", () => {
    const theme = buildTheme(["#1D4ED8", "#E11D48", "#F59E0B", "#111827", "#F8FAFC"]);
    expect(parseColor(theme.ramps.primary[50]).oklch.l).toBeGreaterThan(parseColor(theme.ramps.primary[950]).oklch.l);
    expect(theme.modes.light["canvas"]).toBeTruthy();
    expect(theme.contrast.light).toHaveLength(16);
  });

  it("repairs failing semantic pairs without changing primitive ramps", () => {
    const theme = buildTheme(["#172A3A", "#246A73", "#5FB49C", "#F3B61F", "#F4F1DE"]);
    expect(theme.unresolvedViolations.length).toBeGreaterThan(0);

    const repaired = repairThemeContrast(theme);

    expect(repaired.unresolvedViolations).toEqual([]);
    expect(repaired.ramps).toEqual(theme.ramps);
    expect(repaired.approvedContrastPairs).toHaveLength(32);
    expect(repaired.approvedContrastPairs.every((pair) => pair.ratio >= pair.threshold)).toBe(true);
    (["light", "dark"] as const).forEach((mode) => {
      theme.contrast[mode].filter((pair) => !pair.passes).forEach((failingPair) => {
        const repairedPair = repaired.contrast[mode].find((pair) => pair.id === failingPair.id);
        expect(repairedPair?.passes, `${mode} ${failingPair.id}`).toBe(true);
        expect(
          repairedPair?.foreground !== failingPair.foreground || repairedPair?.background !== failingPair.background,
          `${mode} ${failingPair.id}`,
        ).toBe(true);
      });
    });
  });

  it("repairs generated palettes across every harmony", () => {
    for (const harmony of ["free", "monochromatic", "analogous", "complementary", "split-complementary", "triadic", "tetradic"] as const) {
      for (let seed = 0; seed < 6; seed += 1) {
        const theme = buildTheme(createPaletteRecipe(5, harmony, seed).colors);
        expect(repairThemeContrast(theme).unresolvedViolations, `${harmony} seed ${seed}`).toEqual([]);
      }
    }
  });

  it("round-trips versioned share state", () => {
    const recipe = createPaletteRecipe(5, "analogous", 99);
    const decoded = decodeRecipe(new URLSearchParams(encodeRecipe(recipe)));
    expect(decoded.recipe).toEqual({ ...recipe, seed: 0 });
    expect(encodeRecipe(recipe)).not.toContain("seed=");
  });

  it("rejects future share versions without substituting state", () => {
    expect(decodeRecipe(new URLSearchParams("v=2")).error).toContain("newer format");
  });

  it("exports DTCG-shaped JSON", () => {
    const theme = buildTheme(["#1D4ED8", "#E11D48", "#F59E0B"]);
    const value = JSON.parse(exportDtcg(theme));
    expect(value.$schema).toContain("2025.10");
    expect(value.color.primitive.primary[500].$type).toBe("color");
    expect(value.color.primitive.primary[500].$value.colorSpace).toBe("oklch");
    expect(value.color.primitive.primary[500].$value.components).toHaveLength(3);
    expect(value.color.primitive.primary[500].$value.hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("creates an unbranded 4K SVG source for PNG downloads", () => {
    const svg = exportSvg(["#111111", "#FFFFFF"], "Palette", {
      width: 3840,
      height: 2160,
      includeBranding: false,
    });

    expect(svg).toContain('width="3840" height="2160"');
    expect(svg).toContain('viewBox="0 0 3840 2160"');
    expect(svg).toContain('height="2160" fill="#111111"');
    expect(svg).not.toContain("Made with Clove Colors");
  });
});
