import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { createThemePreviewVariables } from "@/lib/color/theme-preview";
import { writeCurrentPalette, writePalettePreviewEnabled } from "@/lib/color/storage";
import { PalettePreviewToggle } from "./palette-preview-toggle";

describe("PalettePreviewToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("style");
    delete document.documentElement.dataset.palettePreview;
  });

  afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute("style");
    delete document.documentElement.dataset.palettePreview;
  });

  it("applies and removes both site and shadcn theme variables", async () => {
    render(<PalettePreviewToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Preview palette" }));

    const expected = createThemePreviewVariables(DEFAULT_PALETTE_RECIPE);
    await waitFor(() => expect(document.documentElement.dataset.palettePreview).toBe("enabled"));
    expect(document.documentElement.style.getPropertyValue("--paper")).toBe(expected["--paper"]);
    expect(document.documentElement.style.getPropertyValue("--primary")).toBe(expected["--primary"]);
    expect(screen.getByRole("button", { name: "Palette on" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Palette on" }));
    await waitFor(() => expect(document.documentElement.dataset.palettePreview).toBeUndefined());
    expect(document.documentElement.style.getPropertyValue("--paper")).toBe("");
    expect(document.documentElement.style.getPropertyValue("--primary")).toBe("");
  });

  it("follows current palette changes while previewing", async () => {
    render(<PalettePreviewToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Preview palette" }));
    const updatedRecipe = { ...DEFAULT_PALETTE_RECIPE, colors: ["#101820", "#FEE715", "#DDA0DD", "#00A6A6", "#F5F5F5"] };

    writeCurrentPalette(window.localStorage, updatedRecipe);

    const expected = createThemePreviewVariables(updatedRecipe);
    await waitFor(() => expect(document.documentElement.style.getPropertyValue("--primary")).toBe(expected["--primary"]));
    expect(screen.getByRole("button").querySelectorAll("i")[0]).toHaveStyle({ background: updatedRecipe.colors[0] });
  });

  it("restores the preview preference on mount", async () => {
    writePalettePreviewEnabled(window.localStorage, true);
    render(<PalettePreviewToggle />);

    await waitFor(() => expect(screen.getByRole("button", { name: "Palette on" })).toHaveAttribute("aria-pressed", "true"));
    expect(document.documentElement.dataset.palettePreview).toBe("enabled");
  });
});
