import { buildTheme, repairThemeContrast } from "./engine";
import type { PaletteRecipeV1 } from "./types";

export type ThemePreviewVariables = Record<`--${string}`, string>;

export function createThemePreviewVariables(recipe: PaletteRecipeV1): ThemePreviewVariables {
  const theme = repairThemeContrast(buildTheme(recipe.colors));
  const tokens = theme.modes.light;
  const chartColors = Array.from({ length: 5 }, (_, index) => recipe.colors[index % recipe.colors.length]);

  return {
    // Clove's interface tokens.
    "--paper": tokens.canvas,
    "--paper-raised": tokens["surface-raised"],
    "--ink": tokens["text-primary"],
    "--ink-muted": tokens["text-secondary"],
    "--line": tokens["border-default"],
    "--line-strong": tokens["border-strong"],
    "--signal": tokens["action-primary"],
    "--signal-soft": tokens.selection,
    "--danger": tokens["status-danger-text"],
    "--success": tokens["status-success-text"],
    "--brand-1": chartColors[0],
    "--brand-2": chartColors[1],
    "--brand-3": chartColors[2],
    "--brand-4": chartColors[3],

    // shadcn's semantic tokens.
    "--background": tokens.canvas,
    "--foreground": tokens["text-primary"],
    "--card": tokens["surface-raised"],
    "--card-foreground": tokens["text-primary"],
    "--popover": tokens["surface-raised"],
    "--popover-foreground": tokens["text-primary"],
    "--primary": tokens["action-primary"],
    "--primary-foreground": tokens["action-on-primary"],
    "--secondary": tokens["action-secondary"],
    "--secondary-foreground": tokens["action-on-secondary"],
    "--muted": tokens["surface-muted"],
    "--muted-foreground": tokens["text-secondary"],
    "--accent": tokens.selection,
    "--accent-foreground": tokens["text-primary"],
    "--destructive": tokens["status-danger-text"],
    "--border": tokens["border-default"],
    "--input": tokens["border-strong"],
    "--ring": tokens["focus-ring"],
    "--chart-1": chartColors[0],
    "--chart-2": chartColors[1],
    "--chart-3": chartColors[2],
    "--chart-4": chartColors[3],
    "--chart-5": chartColors[4],
    "--sidebar": tokens.surface,
    "--sidebar-foreground": tokens["text-primary"],
    "--sidebar-primary": tokens["action-primary"],
    "--sidebar-primary-foreground": tokens["action-on-primary"],
    "--sidebar-accent": tokens.selection,
    "--sidebar-accent-foreground": tokens["text-primary"],
    "--sidebar-border": tokens["border-default"],
    "--sidebar-ring": tokens["focus-ring"],
  };
}
