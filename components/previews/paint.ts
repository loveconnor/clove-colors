import { bestTextColor, parseColor } from "@/lib/color/engine";
import type { Palette, Theme } from "@/lib/color/types";

// The photo and sleeve use the original swatches, including those without
// an assigned UI role. Custom palettes can be unordered or have only 3 colors.
export function previewPaint(colors: string[]) {
  const sorted = colors.map(parseColor).sort((a, b) => a.luminance - b.luminance);
  const darkest = sorted[0].hex;
  const lightest = sorted[sorted.length - 1].hex;
  const art = [...sorted].sort((a, b) => b.oklch.c - a.oklch.c)[0].hex;
  return {
    "--ink-tone": `color-mix(in srgb, ${darkest} 66%, black)`,
    "--print": `color-mix(in srgb, ${art} 19%, color-mix(in srgb, ${lightest} 68%, white))`,
    "--print-text": `color-mix(in srgb, ${darkest} 28%, black)`,
    "--art": art,
    "--on-art": bestTextColor(art),
    "--secondary": sorted[1].hex,
    "--accent-tone": sorted[Math.floor(sorted.length / 2)].hex,
  };
}

export function studioProject(palette?: Palette) {
  if (palette?.properties?.context === "editorial") return palette.properties.family === "purple" ? 2 : 1;
  return 0;
}

export function thumbnailColors(palette: Palette, theme: Theme) {
  const dark = palette.properties?.luminance === "dark";
  const tokens = theme.modes[dark ? "dark" : "light"];
  return {
    "--canvas": tokens.canvas,
    "--text": tokens["text-primary"],
    "--action": tokens["action-primary"],
    "--on-action": tokens["action-on-primary"],
    "--mat": palette.recipe.colors[dark ? 1 : 2],
  };
}

// Pick a sleeve that shows the theme's dominant inks in both views.
export function featuredTrack(palette?: Palette) {
  switch (palette?.properties?.family) {
    case "teal": case "brown": return 1;
    case "cyan": case "blue": return 2;
    case "purple": case "gray": return 3;
    default: return 0;
  }
}
