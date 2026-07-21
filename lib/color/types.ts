export const HARMONIES = [
  "free",
  "monochromatic",
  "analogous",
  "complementary",
  "split-complementary",
  "triadic",
  "tetradic",
] as const;

export type Harmony = (typeof HARMONIES)[number];

export interface ColorRecord {
  input: string;
  hex: string;
  rgb: { r: number; g: number; b: number };
  oklch: { l: number; c: number; h: number };
  luminance: number;
  inSrgb: boolean;
}

export interface PaletteRecipeV1 {
  version: 1;
  seed: number;
  harmony: Harmony;
  colors: string[];
  locked: boolean[];
}

export interface SavedPaletteV1 {
  version: 1;
  id: string;
  sequence: number;
  name: string;
  recipe: PaletteRecipeV1;
  createdAt: string;
  updatedAt: string;
}

export interface PaletteProvenance {
  author: "Connor Love";
  createdAt: string;
  reviewedAt: string;
  method: "original-curation";
}

export interface Palette {
  recipe: PaletteRecipeV1;
  slug?: string;
  name?: string;
  tags?: string[];
  usageNote?: string;
  provenance?: PaletteProvenance;
  properties?: {
    family: string;
    temperature: "warm" | "cool" | "mixed";
    chroma: "muted" | "vivid";
    luminance: "light" | "dark" | "balanced";
    context: "product" | "brand" | "editorial" | "data";
  };
}

export const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type RampStep = (typeof RAMP_STEPS)[number];
export type RampName =
  | "neutral"
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "danger";

export type ColorRamp = Record<RampStep, string>;
export type SemanticTokens = Record<string, string>;

export interface RoleAssignments {
  primary: number;
  secondary: number;
  accent: number;
  neutral: number;
}

export interface ThemeRecipeV1 {
  version: 1;
  palette: PaletteRecipeV1;
  assignments: RoleAssignments;
  rampSettings: { steps: typeof RAMP_STEPS; gamut: "srgb" };
  modes: Array<"light" | "dark">;
}

export interface ContrastResult {
  id: string;
  foregroundRole: string;
  backgroundRole: string;
  foreground: string;
  background: string;
  ratio: number;
  threshold: 3 | 4.5 | 7;
  passes: boolean;
  suggestion?: string;
}

export interface Theme {
  schemaVersion: 1;
  ramps: Record<RampName, ColorRamp>;
  assignments: RoleAssignments;
  modes: {
    light: SemanticTokens;
    dark: SemanticTokens;
  };
  contrast: {
    light: ContrastResult[];
    dark: ContrastResult[];
  };
  approvedContrastPairs: ContrastResult[];
  unresolvedViolations: ContrastResult[];
}

export type ExportFormat = "css" | "css-hex" | "tailwind" | "dtcg" | "json" | "svg";
