"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { createThemePreviewVariables } from "@/lib/color/theme-preview";
import {
  CURRENT_PALETTE_CHANGED_EVENT,
  CURRENT_PALETTE_STORAGE_KEY,
  PALETTE_PREVIEW_STORAGE_KEY,
  readCurrentPalette,
  readPalettePreviewEnabled,
  writePalettePreviewEnabled,
} from "@/lib/color/storage";
import type { PaletteRecipeV1 } from "@/lib/color/types";
import { Button } from "./ui/button";

export function PalettePreviewToggle() {
  const [recipe, setRecipe] = useState<PaletteRecipeV1>(DEFAULT_PALETTE_RECIPE);
  const [isEnabled, setIsEnabled] = useState(false);
  const variables = useMemo(() => createThemePreviewVariables(recipe), [recipe]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setRecipe(readCurrentPalette(window.localStorage) ?? DEFAULT_PALETTE_RECIPE);
      setIsEnabled(readPalettePreviewEnabled(window.localStorage));
    });

    const handlePaletteChange = (event: Event) => {
      setRecipe((event as CustomEvent<PaletteRecipeV1>).detail);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === CURRENT_PALETTE_STORAGE_KEY) {
        setRecipe(readCurrentPalette(window.localStorage) ?? DEFAULT_PALETTE_RECIPE);
      }
      if (event.key === null || event.key === PALETTE_PREVIEW_STORAGE_KEY) {
        setIsEnabled(readPalettePreviewEnabled(window.localStorage));
      }
    };

    window.addEventListener(CURRENT_PALETTE_CHANGED_EVENT, handlePaletteChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      cancelled = true;
      window.removeEventListener(CURRENT_PALETTE_CHANGED_EVENT, handlePaletteChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const variableNames = Object.keys(variables);

    if (isEnabled) {
      for (const [name, value] of Object.entries(variables)) root.style.setProperty(name, value);
      root.dataset.palettePreview = "enabled";
    } else {
      for (const name of variableNames) root.style.removeProperty(name);
      delete root.dataset.palettePreview;
    }

    return () => {
      for (const name of variableNames) root.style.removeProperty(name);
      delete root.dataset.palettePreview;
    };
  }, [isEnabled, variables]);

  const togglePreview = () => {
    const nextEnabled = !isEnabled;
    writePalettePreviewEnabled(window.localStorage, nextEnabled);
    setIsEnabled(nextEnabled);
  };

  return (
    <Button
      className="palette-preview-toggle"
      type="button"
      variant="ghost"
      title={isEnabled ? "Restore default site colors" : "Apply the current palette to Clove Colors"}
      aria-pressed={isEnabled}
      onClick={togglePreview}
    >
      <span className="palette-preview-swatches" aria-hidden="true">
        {recipe.colors.slice(0, 4).map((color, index) => <i key={`${color}-${index}`} style={{ background: color }} />)}
      </span>
      <span>{isEnabled ? "Theme on" : "Try as theme"}</span>
    </Button>
  );
}
