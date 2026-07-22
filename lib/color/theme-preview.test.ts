import { describe, expect, it } from "vitest";
import { DEFAULT_PALETTE_RECIPE } from "./defaults";
import { buildTheme, repairThemeContrast } from "./engine";
import { createThemePreviewVariables } from "./theme-preview";

describe("theme preview variables", () => {
  it("maps a generated palette to Clove and shadcn semantic variables", () => {
    const variables = createThemePreviewVariables(DEFAULT_PALETTE_RECIPE);
    const tokens = repairThemeContrast(buildTheme(DEFAULT_PALETTE_RECIPE.colors)).modes.light;

    expect(variables["--paper"]).toBe(tokens.canvas);
    expect(variables["--signal"]).toBe(tokens["action-primary"]);
    expect(variables["--brand-4"]).toBe(DEFAULT_PALETTE_RECIPE.colors[3]);
    expect(variables["--background"]).toBe(tokens.canvas);
    expect(variables["--primary"]).toBe(tokens["action-primary"]);
    expect(variables["--primary-foreground"]).toBe(tokens["action-on-primary"]);
    expect(variables["--sidebar-primary"]).toBe(tokens["action-primary"]);
    expect(variables["--chart-1"]).toBe(DEFAULT_PALETTE_RECIPE.colors[0]);
    expect(variables["--chart-5"]).toBe(DEFAULT_PALETTE_RECIPE.colors[4]);
  });
});
