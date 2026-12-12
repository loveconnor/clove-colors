import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE_RECIPE } from "./defaults";
import { buildTheme } from "./engine";
import { honestThemeVariables } from "./honest-theme";

describe("honestThemeVariables", () => {
  const theme = buildTheme(DEFAULT_PALETTE_RECIPE.colors);

  it.each(["light", "dark"] as const)("paints %s HonestUI roles with the theme's semantic tokens", (mode) => {
    const variables = honestThemeVariables(theme, mode);
    const tokens = theme.modes[mode];
    expect(variables["--hui-color-background-base-primary"]).toBe(tokens.canvas);
    expect(variables["--hui-color-foreground-base-primary"]).toBe(tokens["text-primary"]);
    expect(variables["--hui-color-background-accent-emphasis"]).toBe(tokens["action-primary"]);
    expect(variables["--hui-color-foreground-accent-emphasis"]).toBe(tokens["action-on-primary"]);
    expect(variables["--hui-accent-9"]).toBe(tokens["action-primary"]);
    expect(variables["--hui-color-background-neutral-emphasis"]).toBe(tokens["action-primary"]);
    expect(variables["--hui-color-foreground-base-emphasis"]).toBe(tokens["action-on-primary"]);
  });

  it("fills every step of each scale used in previews", () => {
    const variables = honestThemeVariables(theme, "light");
    for (const scale of ["neutral", "gray", "accent", "success", "danger", "attention"]) {
      for (let step = 1; step <= 12; step += 1) expect(variables[`--hui-${scale}-${step}`]).toBeTruthy();
    }
    for (const step of [6, 8, 9, 11]) expect(variables[`--hui-viz-iris-${step}`]).toBe(theme.ramps.primary[({ 6: 200, 8: 400, 9: 500, 11: 700 } as const)[step as 6 | 8 | 9 | 11]]);
  });

  it("runs light scales from pale to dark and dark scales the other way", () => {
    expect(honestThemeVariables(theme, "light")["--hui-neutral-12"]).toBe(theme.ramps.neutral[900]);
    expect(honestThemeVariables(theme, "dark")["--hui-neutral-12"]).toBe(theme.ramps.neutral[100]);
  });
});
