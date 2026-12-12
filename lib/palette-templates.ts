import type { Palette } from "./color/types";

export const templateLabels = {
  website: "Website",
  dashboard: "Dashboard",
  app: "App",
} as const;
export type Template = keyof typeof templateLabels;
export const templates = Object.keys(templateLabels) as Template[];

export function paletteTemplate(palette: Palette): Template {
  switch (palette.properties?.context) {
    case "data": return "dashboard";
    case "product": return "app";
    default: return "website";
  }
}

export function previewUrl(palette: Palette) {
  return `/visualize?palette=${palette.slug}`;
}
