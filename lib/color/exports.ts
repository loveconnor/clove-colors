import { bestTextColor, parseColor } from "./engine";
import { RAMP_STEPS, type ExportFormat, type Theme } from "./types";

function oklchValue(hex: string) {
  const { l, c, h } = parseColor(hex).oklch;
  return `oklch(${(l * 100).toFixed(2)}% ${c.toFixed(4)} ${h.toFixed(2)})`;
}

function cssName(value: string) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
}

export function exportCss(theme: Theme) {
  const primitive = Object.entries(theme.ramps).flatMap(([name, ramp]) =>
    RAMP_STEPS.map((step) => `  --clove-${name}-${step}: ${oklchValue(ramp[step])};`),
  );
  const light = Object.entries(theme.modes.light).map(([name, value]) => `  --clove-${cssName(name)}: ${oklchValue(value)};`);
  const dark = Object.entries(theme.modes.dark).map(([name, value]) => `  --clove-${cssName(name)}: ${oklchValue(value)};`);
  return [":root {", ...primitive, ...light, "}", "", '[data-theme="dark"] {', ...dark, "}"].join("\n");
}

export function exportCssHex(theme: Theme) {
  const primitive = Object.entries(theme.ramps).flatMap(([name, ramp]) =>
    RAMP_STEPS.map((step) => `  --clove-${name}-${step}: ${ramp[step]};`),
  );
  const light = Object.entries(theme.modes.light).map(([name, value]) => `  --clove-${cssName(name)}: ${value};`);
  const dark = Object.entries(theme.modes.dark).map(([name, value]) => `  --clove-${cssName(name)}: ${value};`);
  return [":root {", ...primitive, ...light, "}", "", '[data-theme="dark"] {', ...dark, "}"].join("\n");
}

export function exportTailwind(theme: Theme) {
  const primitives = Object.entries(theme.ramps).flatMap(([name, ramp]) =>
    RAMP_STEPS.map((step) => `  --color-${name}-${step}: ${oklchValue(ramp[step])};`),
  );
  const light = Object.entries(theme.modes.light).map(([name, value]) => `  --color-${cssName(name)}: ${value};`);
  const dark = Object.entries(theme.modes.dark).map(([name, value]) => `  --color-${cssName(name)}: ${value};`);
  return ["@theme {", ...primitives, ...light, "}", "", '@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));', "", '[data-theme="dark"] {', ...dark, "}"].join("\n");
}

export function exportDtcg(theme: Theme) {
  const colorToken = (value: string) => {
    const color = parseColor(value);
    return {
      $type: "color",
      $value: {
        colorSpace: "oklch",
        components: [color.oklch.l, color.oklch.c, color.oklch.h],
        alpha: 1,
        hex: color.hex,
      },
    };
  };
  const ramps = Object.fromEntries(
    Object.entries(theme.ramps).map(([name, ramp]) => [
      name,
      Object.fromEntries(RAMP_STEPS.map((step) => [String(step), colorToken(ramp[step])])),
    ]),
  );
  return JSON.stringify(
    {
      $schema: "https://www.designtokens.org/schemas/2025.10/format.json",
      color: {
        primitive: ramps,
        semantic: {
          light: Object.fromEntries(Object.entries(theme.modes.light).map(([key, value]) => [key, colorToken(value)])),
          dark: Object.fromEntries(Object.entries(theme.modes.dark).map(([key, value]) => [key, colorToken(value)])),
        },
      },
    },
    null,
    2,
  );
}

interface SvgExportOptions {
  width?: number;
  height?: number;
  includeBranding?: boolean;
}

export function exportSvg(
  colors: string[],
  title = "Clove Colors palette",
  { width = 1200, height = 675, includeBranding = true }: SvgExportOptions = {},
) {
  const normalized = colors.map((color) => parseColor(color).hex);
  const scale = Math.min(width / 1200, height / 675);
  const footerHeight = includeBranding ? 45 * scale : 0;
  const paletteHeight = height - footerHeight;
  const band = width / normalized.length;
  const inset = Math.min(24 * scale, band * 0.1);
  const labelSize = Math.min(22 * scale, (band - inset * 2) / 4.5);
  const swatches = normalized.map((color, index) => {
    const text = bestTextColor(color);
    return `<g><rect x="${index * band}" width="${band + 1}" height="${paletteHeight}" fill="${color}"/><text x="${index * band + inset}" y="${paletteHeight - 45 * scale}" fill="${text}" font-family="ui-monospace, monospace" font-size="${labelSize}">${color}</text></g>`;
  });
  const branding = includeBranding
    ? `<text x="${24 * scale}" y="${height - 20 * scale}" fill="#111" font-family="ui-sans-serif, sans-serif" font-size="${18 * scale}">Made with Clove Colors</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><rect width="${width}" height="${height}" fill="#fff"/><title>${title}</title>${swatches.join("")}${branding}</svg>`;
}

export function exportTheme(theme: Theme, format: ExportFormat) {
  switch (format) {
    case "css": return exportCss(theme);
    case "css-hex": return exportCssHex(theme);
    case "tailwind": return exportTailwind(theme);
    case "dtcg": return exportDtcg(theme);
    case "json": return JSON.stringify(theme, null, 2);
    case "svg": return exportSvg(Object.values(theme.ramps.primary));
  }
}
