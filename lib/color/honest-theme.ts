import type { ColorRamp, RampName, Theme } from "./types";

type Mode = "light" | "dark";
type ScaleStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

const mix = (a: string, b: string, amount = 50) => `color-mix(in oklab, ${a} ${amount}%, ${b})`;

/**
 * Spreads an 11-step ramp (50–950) across HonestUI's 12-step scale, whose
 * steps have fixed jobs: 1–2 page backgrounds, 3–5 component fills, 6–8
 * borders, 9–10 solid fills, 11 quiet text, 12 strong text.
 */
function toScale(ramp: ColorRamp, mode: Mode): Record<ScaleStep, string> {
  if (mode === "light") {
    return {
      1: mix(ramp[50], "#ffffff"), 2: ramp[50], 3: mix(ramp[50], ramp[100]), 4: ramp[100],
      5: mix(ramp[100], ramp[200]), 6: ramp[200], 7: ramp[300], 8: ramp[400],
      9: ramp[500], 10: ramp[600], 11: ramp[700], 12: ramp[900],
    };
  }
  return {
    1: ramp[950], 2: mix(ramp[950], ramp[900]), 3: ramp[900], 4: mix(ramp[900], ramp[800]),
    5: ramp[800], 6: mix(ramp[800], ramp[700]), 7: ramp[700], 8: ramp[600],
    9: ramp[500], 10: ramp[400], 11: ramp[300], 12: ramp[100],
  };
}

function scaleVariables(name: string, ramp: ColorRamp, mode: Mode) {
  return Object.fromEntries(Object.entries(toScale(ramp, mode)).map(([step, value]) => [`--hui-${name}-${step}`, value]));
}

// HonestUI chart and avatar hues, each answered by the palette ramp
// closest to its job, so every visible color comes from this palette.
const vizSources: Record<string, RampName> = {
  iris: "primary", blue: "info", sky: "secondary", cyan: "accent", mint: "accent", jade: "accent",
  teal: "accent", grass: "success", green: "success", lime: "success", gold: "warning", orange: "warning",
  pink: "danger", crimson: "danger", purple: "secondary",
};
const vizSteps: Record<Mode, Record<6 | 8 | 9 | 11, keyof ColorRamp>> = {
  light: { 6: 200, 8: 400, 9: 500, 11: 700 },
  dark: { 6: 800, 8: 600, 9: 500, 11: 300 },
};

/**
 * CSS custom properties that repaint HonestUI components with a
 * generated theme. Raw scales come from the ramps; the roles people judge a
 * palette by (canvas, text, borders, primary action) come from the theme's
 * contrast-checked semantic tokens, so the preview matches the exported system.
 */
export function honestThemeVariables(theme: Theme, mode: Mode): Record<string, string> {
  const tokens = theme.modes[mode];
  const { ramps } = theme;
  const viz = Object.fromEntries(Object.entries(vizSources).flatMap(([hue, source]) =>
    Object.entries(vizSteps[mode]).map(([step, rampStep]) => [`--hui-viz-${hue}-${step}`, ramps[source][rampStep]])));

  return {
    ...scaleVariables("neutral", ramps.neutral, mode),
    ...scaleVariables("gray", ramps.neutral, mode),
    ...scaleVariables("accent", ramps.primary, mode),
    ...scaleVariables("success", ramps.success, mode),
    ...scaleVariables("danger", ramps.danger, mode),
    ...scaleVariables("attention", ramps.warning, mode),
    ...viz,
    "--hui-accent-9": tokens["action-primary"],
    "--hui-accent-10": tokens["action-primary-hover"],
    "--hui-accent-11": tokens["action-primary-hover"],
    "--hui-accent-contrast": tokens["action-on-primary"],
    "--hui-alpha-a2": mix(tokens["text-primary"], "transparent", 10),
    "--hui-alpha-a4": mix(tokens["text-primary"], "transparent", 20),

    "--hui-color-background-base-primary": tokens.canvas,
    "--hui-color-background-base-primary-hover": mix(tokens["text-primary"], tokens.canvas, 5),
    "--hui-color-background-base-secondary": tokens.surface,
    "--hui-color-background-panel": tokens["surface-raised"],
    "--hui-color-background-raised": tokens["surface-raised"],
    "--hui-color-background-overlay": tokens["surface-raised"],
    "--hui-color-background-overlay-hover": mix(tokens["text-primary"], tokens["surface-raised"], 6),
    "--hui-color-background-field": tokens["surface-raised"],
    "--hui-color-background-neutral-primary": tokens.surface,
    "--hui-color-background-neutral-secondary": tokens["surface-muted"],
    // HonestUI fills its default (primary) button with this; the palette's
    // own role for the main call to action is action-primary.
    "--hui-color-background-neutral-emphasis": tokens["action-primary"],
    "--hui-color-background-accent-primary": tokens.selection,
    "--hui-color-background-accent-emphasis": tokens["action-primary"],
    "--hui-color-background-accent-emphasis-hover": tokens["action-primary-hover"],
    "--hui-color-foreground-base-primary": tokens["text-primary"],
    "--hui-color-foreground-base-secondary": tokens["text-secondary"],
    "--hui-color-foreground-base-emphasis": tokens["action-on-primary"],
    "--hui-color-foreground-accent-primary": tokens["action-primary"],
    "--hui-color-foreground-accent-emphasis": tokens["action-on-primary"],
    "--hui-color-foreground-success-primary": tokens["status-success-text"],
    "--hui-color-foreground-danger-primary": tokens["status-danger-text"],
    "--hui-color-foreground-attention-primary": tokens["status-warning-text"],
    "--hui-color-border-base-primary": tokens["border-default"],
    "--hui-color-border-base-secondary": tokens["border-default"],
    "--hui-color-border-base-tertiary": tokens["border-strong"],
    "--hui-color-border-field": tokens["border-strong"],
    "--hui-color-border-accent-emphasis": tokens["action-primary"],
    "--hui-focus-ring": `2px solid ${tokens["focus-ring"]}`,
  };
}
