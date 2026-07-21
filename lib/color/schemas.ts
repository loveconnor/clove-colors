import { z } from "zod";
import { HARMONIES } from "./types";

const colorString = z.string().trim().min(1).max(80);

export const paletteRecipeV1Schema = z
  .object({
    version: z.literal(1),
    seed: z.number().int().min(0).max(2_147_483_647),
    harmony: z.enum(HARMONIES),
    colors: z.array(colorString).min(3).max(10),
    locked: z.array(z.boolean()).min(3).max(10),
  })
  .superRefine((value, ctx) => {
    if (value.colors.length !== value.locked.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Colors and lock states must have the same length.",
        path: ["locked"],
      });
    }
  });

export const savedPaletteV1Schema = z.object({
  version: z.literal(1),
  id: z.string().min(1).max(80),
  sequence: z.number().int().min(1).max(10_000),
  name: z.string().trim().min(1).max(60),
  recipe: paletteRecipeV1Schema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const savedPaletteCollectionV1Schema = z.object({
  version: z.literal(1),
  palettes: z.array(savedPaletteV1Schema).max(50),
});

export const roleAssignmentsSchema = z.object({
  primary: z.number().int().min(0).max(9),
  secondary: z.number().int().min(0).max(9),
  accent: z.number().int().min(0).max(9),
  neutral: z.number().int().min(0).max(9),
});

export const themeRecipeV1Schema = z.object({
  version: z.literal(1),
  palette: paletteRecipeV1Schema,
  assignments: roleAssignmentsSchema,
  rampSettings: z.object({ steps: z.tuple([z.literal(50), z.literal(100), z.literal(200), z.literal(300), z.literal(400), z.literal(500), z.literal(600), z.literal(700), z.literal(800), z.literal(900), z.literal(950)]), gamut: z.literal("srgb") }),
  modes: z.array(z.enum(["light", "dark"])).min(1).max(2),
});

export const curatedPaletteSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  name: z.string().min(1).max(60),
  tags: z.array(z.string().min(1).max(30)).min(1).max(8),
  usageNote: z.string().min(20).max(240),
  recipe: paletteRecipeV1Schema,
  provenance: z.object({ author: z.literal("Clove Colors"), createdAt: z.string().date(), reviewedAt: z.string().date(), method: z.literal("original-curation") }),
  properties: z.object({ family: z.string().min(1).max(30), temperature: z.enum(["warm", "cool", "mixed"]), chroma: z.enum(["muted", "vivid"]), luminance: z.enum(["light", "dark", "balanced"]), context: z.enum(["product", "brand", "editorial", "data"]) }),
});

export const generatePaletteInputSchema = z.object({
  count: z.number().int().min(3).max(10).default(5),
  harmony: z.enum(HARMONIES).default("free"),
  seed: z.number().int().min(0).max(2_147_483_647).default(1847),
  lockedColors: z
    .array(z.object({ index: z.number().int().min(0).max(9), color: colorString }))
    .max(10)
    .optional(),
});

export const buildThemeInputSchema = z.object({
  colors: z.array(colorString).min(3).max(10),
  assignments: roleAssignmentsSchema.optional(),
});

export const contrastInputSchema = z.object({
  pairs: z
    .array(
      z.object({
        foreground: colorString,
        background: colorString,
        threshold: z.union([z.literal(3), z.literal(4.5), z.literal(7)]).default(4.5),
        label: z.string().trim().min(1).max(80).optional(),
      }),
    )
    .min(1)
    .max(24),
});

export const searchPalettesInputSchema = z.object({
  query: z.string().trim().max(80).optional(),
  family: z.string().trim().max(30).optional(),
  temperature: z.enum(["warm", "cool", "mixed"]).optional(),
  chroma: z.enum(["muted", "vivid"]).optional(),
  luminance: z.enum(["light", "dark", "balanced"]).optional(),
  context: z.enum(["product", "brand", "editorial", "data"]).optional(),
  limit: z.number().int().min(1).max(24).default(12),
});

export const exportTokensInputSchema = z.object({
  colors: z.array(colorString).min(3).max(10),
  format: z.enum(["css", "tailwind", "dtcg", "json"]),
});
