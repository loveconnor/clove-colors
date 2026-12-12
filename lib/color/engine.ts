import {
  converter,
  differenceEuclidean,
  formatHex,
  inGamut,
  toGamut,
  wcagContrast,
  wcagLuminance,
  type Color,
  type Oklch,
  type Rgb,
} from "culori";
import {
  RAMP_STEPS,
  type ColorRamp,
  type ColorRecord,
  type ContrastResult,
  type Harmony,
  type PaletteRecipeV1,
  type RampName,
  type RoleAssignments,
  type SemanticTokens,
  type Theme,
} from "./types";

const toOklch = converter("oklch");
const toRgb = converter("rgb");
const mapToSrgb = toGamut("rgb", "oklch");
const isInSrgb = inGamut("rgb");
const deltaE = differenceEuclidean("oklch");
const perceptualDistance = differenceEuclidean("oklab");

const LIGHTNESS = [0.97, 0.94, 0.89, 0.82, 0.73, 0.64, 0.55, 0.47, 0.39, 0.31, 0.22];
const CHROMA_CURVE = [0.12, 0.2, 0.34, 0.54, 0.76, 0.96, 1, 0.86, 0.68, 0.5, 0.3];
const PALETTE_LIGHTNESS = [0.22, 0.32, 0.42, 0.52, 0.6, 0.68, 0.76, 0.83, 0.89, 0.95];
const PALETTE_CHROMA = [0.28, 0.58, 0.86, 1, 0.88, 0.75, 0.6, 0.44, 0.26, 0.1];
const HARMONY_FAMILIES: Record<"complementary" | "split-complementary" | "triadic" | "tetradic", number[]> = {
  complementary: [0, 180],
  "split-complementary": [0, 150, 210],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
};
const FREE_HUE_STRUCTURES = [
  [0, 0, 160, 195, 25],
  [0, 32, 180, 0, 32],
  [0, -28, 28, 180, 0],
  [0, 120, 240, 0, 120],
  [0, 0, 30, 180, 0],
] as const;
const PALETTE_CANDIDATES = 32;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 4) {
  const power = 10 ** digits;
  return Math.round(value * power) / power;
}

function normalizeHue(value = 0) {
  return ((value % 360) + 360) % 360;
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function asOklchString(color: Oklch) {
  return `oklch(${round(color.l * 100, 2)}% ${round(color.c, 4)} ${round(normalizeHue(color.h), 2)})`;
}

function asHex(color: Color) {
  return formatHex(color).toUpperCase();
}

export function parseColor(input: string): ColorRecord {
  const rawOklch = toOklch(input);
  if (!rawOklch) throw new Error(`“${input}” is not a supported color.`);
  const wasInSrgb = isInSrgb(input);
  const mappedRgb = mapToSrgb(rawOklch);
  const normalizedOklch = toOklch(mappedRgb);
  if (!normalizedOklch) throw new Error(`“${input}” could not be converted.`);
  const rgb = toRgb(mappedRgb) as Rgb;
  const hex = asHex(mappedRgb);
  return {
    input,
    hex,
    rgb: {
      r: Math.round(clamp(rgb.r, 0, 1) * 255),
      g: Math.round(clamp(rgb.g, 0, 1) * 255),
      b: Math.round(clamp(rgb.b, 0, 1) * 255),
    },
    oklch: {
      l: round(normalizedOklch.l),
      c: round(normalizedOklch.c),
      h: round(normalizeHue(normalizedOklch.h), 2),
    },
    luminance: round(wcagLuminance(mappedRgb), 5),
    inSrgb: wasInSrgb,
  };
}

function profileIndex(index: number, count: number) {
  return Math.round((index / Math.max(1, count - 1)) * (PALETTE_LIGHTNESS.length - 1));
}

function harmonyOffset(
  harmony: Harmony,
  index: number,
  count: number,
  freeStructure: readonly number[],
) {
  if (harmony === "monochromatic") return 0;
  if (harmony === "analogous") {
    const position = count === 1 ? 0.5 : index / (count - 1);
    return -38 + position * 76;
  }
  if (harmony === "free") return freeStructure[index % freeStructure.length];
  const families = HARMONY_FAMILIES[harmony];
  return families[index % families.length];
}

function paletteQualityScore(colors: string[]) {
  const parsed = colors.map(parseColor);
  let minimumDistance = Number.POSITIVE_INFINITY;
  for (let first = 0; first < colors.length; first += 1) {
    for (let second = first + 1; second < colors.length; second += 1) {
      minimumDistance = Math.min(minimumDistance, perceptualDistance(colors[first], colors[second]));
    }
  }
  const lightnesses = parsed.map((color) => color.oklch.l);
  const chromas = parsed.map((color) => color.oklch.c);
  const lightnessRange = Math.max(...lightnesses) - Math.min(...lightnesses);
  const chromaRange = Math.max(...chromas) - Math.min(...chromas);
  const nearNeutralCount = chromas.filter((chroma) => chroma < 0.055).length;
  const vividShare = chromas.filter((chroma) => chroma > 0.18).length / colors.length;

  let score = minimumDistance * 180 + lightnessRange * 55 + chromaRange * 35;
  if (minimumDistance < 0.055) score -= (0.055 - minimumDistance) * 500;
  if (lightnessRange < 0.48) score -= (0.48 - lightnessRange) * 100;
  if (Math.min(...lightnesses) < 0.34) score += 5;
  if (Math.max(...lightnesses) > 0.88) score += 5;
  if (colors.length >= 4 && nearNeutralCount === 0) score -= 8;
  if (vividShare > 0.5) score -= (vividShare - 0.5) * 30;
  return score;
}

export function analyzePaletteQuality(colors: string[]) {
  const parsed = colors.map(parseColor);
  const lightnesses = parsed.map((color) => color.oklch.l);
  const chromas = parsed.map((color) => color.oklch.c);
  let minimumDistance = Number.POSITIVE_INFINITY;
  for (let first = 0; first < colors.length; first += 1) {
    for (let second = first + 1; second < colors.length; second += 1) {
      minimumDistance = Math.min(minimumDistance, perceptualDistance(colors[first], colors[second]));
    }
  }
  return {
    minimumDistance: round(minimumDistance),
    lightnessRange: round(Math.max(...lightnesses) - Math.min(...lightnesses)),
    chromaRange: round(Math.max(...chromas) - Math.min(...chromas)),
    nearNeutralCount: chromas.filter((chroma) => chroma < 0.055).length,
    vividShare: round(chromas.filter((chroma) => chroma > 0.18).length / colors.length),
  };
}

function generatePaletteColors(
  count: number,
  harmony: Harmony,
  seed: number,
  lockedByIndex: Map<number, string>,
) {
  const lockedAnchor = [...lockedByIndex.values()]
    .map(parseColor)
    .sort((first, second) => second.oklch.c - first.oklch.c)[0];
  let bestColors: string[] = [];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (let attempt = 0; attempt < PALETTE_CANDIDATES; attempt += 1) {
    const candidateSeed = (seed + Math.imul(attempt + 1, 0x9e3779b1)) >>> 0;
    const random = mulberry32(candidateSeed);
    const anchorHue = lockedAnchor?.oklch.h ?? random() * 360;
    const maximumChroma = harmony === "monochromatic"
      ? 0.13 + random() * 0.055
      : 0.16 + random() * 0.065;
    const freeStructure = FREE_HUE_STRUCTURES[Math.floor(random() * FREE_HUE_STRUCTURES.length)];
    const colors = Array.from({ length: count }, (_, index) => {
      const locked = lockedByIndex.get(index);
      if (locked) return locked;
      const profile = profileIndex(index, count);
      const lightness = clamp(PALETTE_LIGHTNESS[profile] + (random() - 0.5) * 0.045, 0.18, 0.97);
      const chroma = clamp(maximumChroma * PALETTE_CHROMA[profile] + (random() - 0.5) * 0.016, 0.012, 0.235);
      const hue = normalizeHue(
        anchorHue + harmonyOffset(harmony, index, count, freeStructure) + (random() - 0.5) * 7,
      );
      return parseColor(asOklchString({ mode: "oklch", l: lightness, c: chroma, h: hue })).hex;
    });
    const score = paletteQualityScore(colors);
    if (score > bestScore) {
      bestColors = colors;
      bestScore = score;
    }
  }
  return bestColors;
}

export function createPaletteRecipe(
  count = 5,
  harmony: Harmony = "free",
  seed = 1847,
  lockedColors: Array<{ index: number; color: string }> = [],
): PaletteRecipeV1 {
  const safeCount = clamp(Math.round(count), 3, 10);
  const lockedByIndex = new Map(lockedColors.map((item) => [item.index, parseColor(item.color).hex]));
  const colors = generatePaletteColors(safeCount, harmony, seed, lockedByIndex);
  return {
    version: 1,
    seed,
    harmony,
    colors,
    locked: colors.map((_, index) => lockedByIndex.has(index)),
  };
}

export function regeneratePalette(recipe: PaletteRecipeV1, nextSeed = recipe.seed + 1): PaletteRecipeV1 {
  const safeSeed = nextSeed & 0x7fffffff;
  const lockedColors = recipe.colors.flatMap((color, index) => recipe.locked[index] ? [{ index, color }] : []);
  return createPaletteRecipe(recipe.colors.length, recipe.harmony, safeSeed, lockedColors);
}

export function generateRamp(anchor: string, neutral = false): ColorRamp {
  const source = parseColor(anchor).oklch;
  const sourceHex = parseColor(anchor).hex;
  const maxChroma = neutral ? Math.min(source.c, 0.028) : Math.max(source.c, 0.08);
  const ramp = {} as ColorRamp;
  RAMP_STEPS.forEach((step, index) => {
    const color: Oklch = {
      mode: "oklch",
      l: LIGHTNESS[index],
      c: clamp(maxChroma * CHROMA_CURVE[index], 0, neutral ? 0.03 : 0.24),
      h: source.h,
    };
    ramp[step] = parseColor(asOklchString(color)).hex;
  });
  const anchorIndex = LIGHTNESS.reduce((best, value, index) => Math.abs(value - source.l) < Math.abs(LIGHTNESS[best] - source.l) ? index : best, 0);
  ramp[RAMP_STEPS[anchorIndex]] = sourceHex;
  return ramp;
}

export function suggestRoleAssignments(colors: string[]): RoleAssignments {
  const parsed = colors.map(parseColor);
  const neutral = parsed.reduce((best, color, index) =>
    color.oklch.c < parsed[best].oklch.c ? index : best, 0);
  const primary = parsed.reduce((best, color, index) =>
    color.oklch.c > parsed[best].oklch.c ? index : best, 0);
  const distances = parsed.map((color) => deltaE(color.hex, parsed[primary].hex));
  const secondary = distances.reduce((best, distance, index) =>
    index !== neutral && distance > distances[best] ? index : best,
    primary === 0 ? 1 : 0,
  );
  const accent = parsed
    .map((color, index) => ({ index, score: color.oklch.c + distances[index] / 2 }))
    .filter(({ index }) => ![neutral, primary, secondary].includes(index))
    .sort((a, b) => b.score - a.score)[0]?.index ?? secondary;
  return { primary, secondary, accent, neutral };
}

function readableText(background: string) {
  return wcagContrast("#111111", background) >= wcagContrast("#FFFFFF", background)
    ? "#111111"
    : "#FFFFFF";
}

export function bestTextColor(background: string) {
  const hex = parseColor(background).hex;
  const text = readableText(hex);
  // A narrow band of midtones needs pure black for normal-size labels.
  return wcagContrast(text, hex) >= 4.5 ? text : "#000000";
}

function createSemanticMode(
  ramps: Record<RampName, ColorRamp>,
  mode: "light" | "dark",
): SemanticTokens {
  const light = mode === "light";
  return {
    "canvas": ramps.neutral[light ? 50 : 950],
    "surface": ramps.neutral[light ? 100 : 900],
    "surface-muted": ramps.neutral[light ? 200 : 800],
    "surface-raised": light ? "#FFFFFF" : ramps.neutral[900],
    "text-primary": ramps.neutral[light ? 950 : 50],
    "text-secondary": ramps.neutral[light ? 700 : 300],
    "text-inverse": ramps.neutral[light ? 50 : 950],
    "border-default": ramps.neutral[light ? 300 : 700],
    "border-strong": ramps.neutral[light ? 500 : 500],
    "action-primary": ramps.primary[light ? 600 : 400],
    "action-primary-hover": ramps.primary[light ? 700 : 300],
    "action-primary-active": ramps.primary[light ? 800 : 200],
    "action-on-primary": readableText(ramps.primary[light ? 600 : 400]),
    "action-secondary": ramps.secondary[light ? 600 : 400],
    "action-on-secondary": readableText(ramps.secondary[light ? 600 : 400]),
    "accent": ramps.accent[light ? 600 : 400],
    "focus-ring": ramps.info[light ? 600 : 400],
    "selection": ramps.accent[light ? 200 : 800],
    "status-info-bg": ramps.info[light ? 100 : 900],
    "status-info-text": ramps.info[light ? 800 : 100],
    "status-info-border": ramps.info[light ? 500 : 500],
    "status-success-bg": ramps.success[light ? 100 : 900],
    "status-success-text": ramps.success[light ? 800 : 100],
    "status-success-border": ramps.success[light ? 500 : 500],
    "status-warning-bg": ramps.warning[light ? 100 : 900],
    "status-warning-text": ramps.warning[light ? 900 : 100],
    "status-warning-border": ramps.warning[light ? 600 : 500],
    "status-danger-bg": ramps.danger[light ? 100 : 900],
    "status-danger-text": ramps.danger[light ? 800 : 100],
    "status-danger-border": ramps.danger[light ? 500 : 500],
  };
}

function measureContrast(foreground: string, background: string, threshold: number) {
  const exact = wcagContrast(foreground, background);
  const passes = exact >= threshold;
  const rounded = round(exact, 2);
  // Never display a failing ratio as the threshold it narrowly missed.
  const ratio = !passes && rounded === threshold ? Math.floor(exact * 100) / 100 : rounded;
  return { ratio, passes };
}

function contrastResult(
  tokens: SemanticTokens,
  foregroundRole: string,
  backgroundRole: string,
  threshold: 3 | 4.5 | 7,
): ContrastResult {
  const foreground = tokens[foregroundRole];
  const background = tokens[backgroundRole];
  const { ratio, passes } = measureContrast(foreground, background, threshold);
  const fallback = readableText(background);
  return {
    id: `${foregroundRole}-on-${backgroundRole}`,
    foregroundRole,
    backgroundRole,
    foreground,
    background,
    ratio,
    threshold,
    passes,
    suggestion: passes || wcagContrast(fallback, background) < threshold ? undefined : fallback,
  };
}

function auditMode(tokens: SemanticTokens) {
  return [
    contrastResult(tokens, "text-primary", "canvas", 4.5),
    contrastResult(tokens, "text-secondary", "canvas", 4.5),
    contrastResult(tokens, "action-on-primary", "action-primary", 4.5),
    contrastResult(tokens, "action-on-primary", "action-primary-hover", 4.5),
    contrastResult(tokens, "action-on-primary", "action-primary-active", 4.5),
    contrastResult(tokens, "action-on-secondary", "action-secondary", 4.5),
    contrastResult(tokens, "focus-ring", "canvas", 3),
    contrastResult(tokens, "border-default", "surface", 3),
    contrastResult(tokens, "status-info-text", "status-info-bg", 4.5),
    contrastResult(tokens, "status-info-border", "status-info-bg", 3),
    contrastResult(tokens, "status-success-text", "status-success-bg", 4.5),
    contrastResult(tokens, "status-success-border", "status-success-bg", 3),
    contrastResult(tokens, "status-warning-text", "status-warning-bg", 4.5),
    contrastResult(tokens, "status-warning-border", "status-warning-bg", 3),
    contrastResult(tokens, "status-danger-text", "status-danger-bg", 4.5),
    contrastResult(tokens, "status-danger-border", "status-danger-bg", 3),
  ];
}

const FOREGROUND_RAMPS: Partial<Record<string, RampName>> = {
  "text-primary": "neutral",
  "text-secondary": "neutral",
  "border-default": "neutral",
  "focus-ring": "info",
  "status-info-text": "info",
  "status-info-border": "info",
  "status-success-text": "success",
  "status-success-border": "success",
  "status-warning-text": "warning",
  "status-warning-border": "warning",
  "status-danger-text": "danger",
  "status-danger-border": "danger",
};

const BACKGROUND_RAMPS: Partial<Record<string, RampName>> = {
  "action-primary": "primary",
  "action-primary-hover": "primary",
  "action-primary-active": "primary",
  "action-secondary": "secondary",
};

function closestCandidate(candidates: string[], current: string) {
  return [...candidates].sort(
    (first, second) =>
      perceptualDistance(first, current) - perceptualDistance(second, current),
  )[0];
}

function coordinatePairRepairs(
  repaired: SemanticTokens,
  relationships: ContrastResult[],
  ramps: Record<RampName, ColorRamp>,
) {
  const foregroundRole = relationships[0]?.foregroundRole;
  if (!foregroundRole) return;

  const options = [repaired[foregroundRole], "#111111", "#FFFFFF"].flatMap((foreground) => {
    const backgrounds: Record<string, string> = {};
    let distance = perceptualDistance(foreground, repaired[foregroundRole]);

    for (const relationship of relationships) {
      const rampName = BACKGROUND_RAMPS[relationship.backgroundRole];
      if (!rampName) return [];
      const passingBackgrounds = RAMP_STEPS
        .map((step) => ramps[rampName][step])
        .filter((background) => wcagContrast(foreground, background) >= relationship.threshold);
      const background = closestCandidate(passingBackgrounds, repaired[relationship.backgroundRole]);
      if (!background) return [];
      backgrounds[relationship.backgroundRole] = background;
      distance += perceptualDistance(background, repaired[relationship.backgroundRole]);
    }

    return [{ foreground, backgrounds, distance }];
  });
  const repair = options.sort((first, second) => first.distance - second.distance)[0];
  if (!repair) return;
  repaired[foregroundRole] = parseColor(repair.foreground).hex;
  Object.entries(repair.backgrounds).forEach(([role, color]) => {
    repaired[role] = parseColor(color).hex;
  });
}

function repairModeContrast(
  tokens: SemanticTokens,
  ramps: Record<RampName, ColorRamp>,
) {
  const repaired = { ...tokens };
  const failingRoles = new Set(
    auditMode(tokens)
      .filter((result) => !result.passes)
      .map((result) => result.foregroundRole),
  );

  for (const foregroundRole of failingRoles) {
    const relationships = auditMode(repaired).filter(
      (result) => result.foregroundRole === foregroundRole,
    );
    const rampName = FOREGROUND_RAMPS[foregroundRole];
    const roleCandidates = rampName
      ? RAMP_STEPS.map((step) => ramps[rampName][step])
      : [];
    const candidates = [repaired[foregroundRole], ...roleCandidates, "#111111", "#FFFFFF"];
    const passingCandidates = [...new Set(candidates)].filter((candidate) =>
      relationships.every((result) =>
        wcagContrast(candidate, repaired[result.backgroundRole]) >= result.threshold,
      ),
    );
    const closest = closestCandidate(passingCandidates, repaired[foregroundRole]);

    if (closest) {
      repaired[foregroundRole] = parseColor(closest).hex;
    } else {
      coordinatePairRepairs(repaired, relationships, ramps);
    }
  }

  return repaired;
}

function withAuditedModes(
  theme: Pick<Theme, "schemaVersion" | "ramps" | "assignments">,
  light: SemanticTokens,
  dark: SemanticTokens,
): Theme {
  const contrast = { light: auditMode(light), dark: auditMode(dark) };
  const allPairs = [...contrast.light, ...contrast.dark];
  return {
    ...theme,
    modes: { light, dark },
    contrast,
    approvedContrastPairs: allPairs.filter((item) => item.passes),
    unresolvedViolations: allPairs.filter((item) => !item.passes),
  };
}

export function repairThemeContrast(theme: Theme): Theme {
  return withAuditedModes(
    theme,
    repairModeContrast(theme.modes.light, theme.ramps),
    repairModeContrast(theme.modes.dark, theme.ramps),
  );
}

export function buildTheme(colors: string[], overrides?: Partial<RoleAssignments>): Theme {
  if (colors.length < 3 || colors.length > 10) throw new Error("A theme needs 3–10 colors.");
  const normalized = colors.map((color) => parseColor(color).hex);
  const assignments = { ...suggestRoleAssignments(normalized), ...overrides };
  for (const index of Object.values(assignments)) {
    if (!normalized[index]) throw new Error("A role assignment points outside the palette.");
  }
  const ramps: Record<RampName, ColorRamp> = {
    neutral: generateRamp(normalized[assignments.neutral], true),
    primary: generateRamp(normalized[assignments.primary]),
    secondary: generateRamp(normalized[assignments.secondary]),
    accent: generateRamp(normalized[assignments.accent]),
    info: generateRamp("#2774D9"),
    success: generateRamp("#198754"),
    warning: generateRamp("#B26A00"),
    danger: generateRamp("#C53D4D"),
  };
  const light = createSemanticMode(ramps, "light");
  const dark = createSemanticMode(ramps, "dark");
  return withAuditedModes({
    schemaVersion: 1,
    ramps,
    assignments,
  }, light, dark);
}

export function checkContrast(
  foreground: string,
  background: string,
  threshold: 3 | 4.5 | 7 = 4.5,
) {
  const fg = parseColor(foreground).hex;
  const bg = parseColor(background).hex;
  const { ratio, passes } = measureContrast(fg, bg, threshold);
  const suggestion = readableText(bg);
  return {
    foreground: fg,
    background: bg,
    ratio,
    threshold,
    passes,
    suggestion: passes || wcagContrast(suggestion, bg) < threshold ? undefined : suggestion,
  };
}
