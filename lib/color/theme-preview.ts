import { formatHex, interpolate, wcagContrast } from "culori";
import { bestTextColor, parseColor } from "./engine";
import type { PaletteRecipeV1 } from "./types";

export type ThemePreviewVariables = Record<`--${string}`, string>;

function blend(base: string, tint: string, amount: number) {
  return formatHex(interpolate([base, tint], "rgb")(amount)).toUpperCase();
}

// Keep the swatch itself when possible. Even an all-pastel palette needs a
// dark text color, and a saturated button must support its label on hover.
function readableShade(color: string, background: string, minimum: number) {
  for (let i = 0; i < 20; i++) {
    const shade = blend(color, "#000", i / 20);
    if (wcagContrast(shade, background) >= minimum) return shade;
  }
  return "#000000";
}

export function createThemePreviewVariables({ colors }: PaletteRecipeV1): ThemePreviewVariables {
  const sorted = colors.map(parseColor).sort((a, b) => a.luminance - b.luminance);
  const darkest = sorted[0].hex;
  const lightest = sorted[sorted.length - 1].hex;
  const vivid = [...sorted].sort((a, b) => b.oklch.c - a.oklch.c);
  const accent = vivid[0].hex;

  // Tint both surface levels. The exported light theme intentionally uses
  // white for raised surfaces, which would leave the site's controls unchanged.
  const tint = blend(lightest, accent, .35);
  const paper = blend(blend("#FAFAFA", tint, .12), darkest, .015);
  const raised = blend("#FEFEFE", tint, .05);
  const soft = blend(paper, accent, .16);
  const ink = readableShade(darkest, paper, 11);
  const muted = readableShade(blend(ink, paper, .32), paper, 6);
  const action = vivid.find(color =>
    color.oklch.c >= vivid[0].oklch.c * .25 && wcagContrast(color.hex, paper) >= 5.5
  )?.hex
    ?? readableShade(accent, paper, 5.5);
  // Key by color so reordering or replacing a swatch can never leave it
  // displaying a label calculated for another background.
  const labels = Object.fromEntries(colors.map(color => {
    const text = [ink, raised].find(candidate => wcagContrast(candidate, color) >= 4.5);
    return [swatchVariable(color), text ?? bestTextColor(color)];
  }));
  const brandColors = Array.from({ length: 4 }, (_, index) => colors[index % colors.length]);

  return {
    ...labels,
    "--paper": paper,
    "--paper-raised": raised,
    "--ink": ink,
    "--ink-muted": muted,
    "--line": blend(paper, ink, .15),
    "--line-strong": blend(paper, ink, .25),
    "--signal": action,
    "--signal-soft": soft,
    "--signal-hover": blend(action, "#000", .18),
    "--code-key": readableShade(accent, raised, 5),
    "--code-string": readableShade(vivid[1].hex, raised, 5),
    "--code-number": readableShade(vivid[2].hex, raised, 5),
    "--danger": blend("#982339", ink, .25),
    "--success": blend("#176441", ink, .25),
    "--brand-1": brandColors[0],
    "--brand-2": brandColors[1],
    "--brand-3": brandColors[2],
    "--brand-4": brandColors[3],
  };
}

function swatchVariable(color: string) {
  const hex = formatHex(color) ?? parseColor(color).hex;
  return `--on-swatch-${hex.slice(1).toUpperCase()}`;
}

export function swatchLabelColor(hex: string) {
  return `var(${swatchVariable(hex)}, ${bestTextColor(hex)})`;
}
