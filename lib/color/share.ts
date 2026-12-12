import { paletteRecipeV1Schema } from "./schemas";
import type { PaletteRecipeV1 } from "./types";

export interface ShareDecodeResult {
  recipe?: PaletteRecipeV1;
  error?: string;
}

export function encodeRecipe(recipe: PaletteRecipeV1) {
  const params = new URLSearchParams();
  params.set("v", "1");
  params.set("h", recipe.harmony);
  params.set("colors", recipe.colors.map((color) => color.replace("#", "")).join("-"));
  params.set("locks", recipe.locked.map((locked) => (locked ? "1" : "0")).join(""));
  return params.toString();
}

export function decodeRecipe(params: URLSearchParams): ShareDecodeResult {
  if (!params.has("v")) return {};
  if (params.get("v") !== "1") {
    return { error: "This share link uses a newer format that this version can’t open. You’re seeing the starter palette, and the link itself is unchanged." };
  }
  const colors = (params.get("colors") ?? "")
    .split("-")
    .filter(Boolean)
    .map((color) => `#${color}`);
  const locks = params.get("locks") ?? "";
  const parsed = paletteRecipeV1Schema.safeParse({
    version: 1,
    seed: Number(params.get("seed") ?? 0),
    harmony: params.get("h"),
    colors,
    locked: colors.map((_, index) => locks[index] === "1"),
  });
  return parsed.success
    ? { recipe: parsed.data }
    : { error: "This share link is incomplete or invalid. Reset to start a new palette." };
}
