import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { buildTheme, repairThemeContrast, suggestRoleAssignments } from "@/lib/color/engine";
import { exportTheme } from "@/lib/color/exports";
import { CURRENT_PALETTE_STORAGE_KEY } from "@/lib/color/storage";
import { Workbench } from "./workbench";

describe("Workbench", () => {
  const writeClipboardText = vi.fn();

  beforeEach(() => {
    window.localStorage.clear();
    writeClipboardText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeClipboardText },
    });
  });
  afterEach(cleanup);

  it("supports generation, locking, and moving into the system workflow", () => {
    render(<Workbench />);
    expect(screen.queryByLabelText(/seed/i)).not.toBeInTheDocument();
    const firstColor = screen.getByLabelText("Color 1") as HTMLInputElement;
    const original = firstColor.value;
    fireEvent.click(screen.getAllByRole("button", { name: /lock #[0-9a-f]{6}/i })[0]);
    fireEvent.click(screen.getByRole("button", { name: /generate/i }));
    expect((screen.getByLabelText("Color 1") as HTMLInputElement).value).toBe(original);
    fireEvent.click(screen.getByRole("button", { name: /view color system/i }));
    expect(screen.getByRole("heading", { name: /color ramps/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /contrast/i }));
    expect(screen.getByRole("heading", { name: /contrast checks/i })).toBeInTheDocument();
  });

  it("explains why a locked palette cannot be regenerated until a color is unlocked", () => {
    render(<Workbench initialRecipe={{ ...DEFAULT_PALETTE_RECIPE, locked: DEFAULT_PALETTE_RECIPE.colors.map(() => true) }} />);
    const generate = screen.getByRole("button", { name: /generate/i });
    expect(generate).toBeDisabled();
    expect(screen.getByText(/all colors are locked/i)).toBeVisible();
    fireEvent.click(screen.getAllByRole("button", { name: /^unlock /i })[0]);
    expect(generate).toBeEnabled();
  });

  it("keeps the working palette when dismissing an invalid color", () => {
    render(<Workbench />);
    const first = screen.getByLabelText("Color 1");
    fireEvent.change(first, { target: { value: "#123456" } });
    fireEvent.blur(first);
    const second = screen.getByLabelText("Color 2");
    fireEvent.change(second, { target: { value: "bad-value" } });
    fireEvent.blur(second);
    expect(screen.getByRole("alert")).toHaveTextContent("not a supported color");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Color 1")).toHaveValue("#123456");
    expect(second).toHaveValue(DEFAULT_PALETTE_RECIPE.colors[1]);
  });

  it("keeps role assignments inside the palette when colors are removed", () => {
    render(<Workbench />);

    fireEvent.click(screen.getByRole("button", { name: "Remove last color" }));

    expect(screen.getByText("4 colors")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View color system" }));
    for (const role of Object.keys(suggestRoleAssignments(DEFAULT_PALETTE_RECIPE.colors))) {
      expect(screen.getByLabelText(role)).toHaveTextContent(/^#[0-9A-F]{6}$/);
    }
  });

  it("preserves surviving role mappings through removal, undo, and redo", () => {
    const originalAssignments = suggestRoleAssignments(DEFAULT_PALETTE_RECIPE.colors);
    const assignedIndexes = new Set(Object.values(originalAssignments));
    const removedIndex = DEFAULT_PALETTE_RECIPE.colors.findIndex((_, index) => !assignedIndexes.has(index));
    const removedColor = DEFAULT_PALETTE_RECIPE.colors[removedIndex];
    const expectOriginalRoleColors = () => {
      for (const [role, index] of Object.entries(originalAssignments)) {
        expect(screen.getByLabelText(role)).toHaveTextContent(DEFAULT_PALETTE_RECIPE.colors[index]);
      }
    };

    expect(removedIndex).toBeGreaterThanOrEqual(0);
    render(<Workbench />);
    fireEvent.click(screen.getByRole("button", { name: `Remove ${removedColor}` }));
    fireEvent.click(screen.getByRole("button", { name: "View color system" }));
    expectOriginalRoleColors();

    fireEvent.click(screen.getByRole("button", { name: "Back to palette" }));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    fireEvent.click(screen.getByRole("button", { name: "View color system" }));
    expectOriginalRoleColors();

    fireEvent.click(screen.getByRole("button", { name: "Back to palette" }));
    fireEvent.click(screen.getByRole("button", { name: "Redo" }));
    fireEvent.click(screen.getByRole("button", { name: "View color system" }));
    expectOriginalRoleColors();
  });

  it("fixes role pairs that need attention", () => {
    render(<Workbench />);
    fireEvent.click(screen.getByRole("button", { name: /view color system/i }));

    fireEvent.click(screen.getByRole("tab", { name: /contrast/i }));
    const fixButton = screen.getByRole("button", { name: /fix \d+ pairs/i });
    fireEvent.click(fixButton);

    expect(screen.getByText("All tested pairs pass. Export values updated.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /fix \d+ pairs/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo fixes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/role pairs fixed\. handoff values updated\. all tested pairs now meet their thresholds/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Undo fixes" }));
    expect(screen.getByText(/^\d+ role pairs need attention\.$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /fix \d+ pairs/i })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows the complete CSS export preview", () => {
    render(<Workbench />);
    fireEvent.click(screen.getByRole("button", { name: /view color system/i }));

    fireEvent.click(screen.getByRole("tab", { name: /export/i }));
    const preview = screen.getByLabelText("Export preview");
    expect(preview.textContent).toBe(exportTheme(buildTheme(DEFAULT_PALETTE_RECIPE.colors), "css"));
    expect(preview.textContent).toContain('[data-theme="dark"]');
    expect(preview.textContent).toContain("--clove-status-danger-border");
    expect(preview.textContent?.trim().endsWith("}")).toBe(true);
  });

  it("updates the handoff preview and copied CSS after fixing role pairs", async () => {
    render(<Workbench />);
    fireEvent.click(screen.getByRole("button", { name: /view color system/i }));
    fireEvent.click(screen.getByRole("tab", { name: /export/i }));
    const originalHandoff = screen.getByLabelText("Export preview").textContent;

    fireEvent.click(screen.getByRole("tab", { name: /contrast/i }));
    fireEvent.click(screen.getByRole("button", { name: /fix \d+ pairs/i }));

    fireEvent.click(screen.getByRole("tab", { name: /export/i }));
    const updatedHandoff = screen.getByLabelText("Export preview").textContent;
    const baseTheme = buildTheme(DEFAULT_PALETTE_RECIPE.colors);
    const repairedTheme = repairThemeContrast(baseTheme);

    expect(updatedHandoff).not.toBe(originalHandoff);
    expect(updatedHandoff).toBe(exportTheme(repairedTheme, "css"));
    expect(updatedHandoff).toContain("oklch(");
    expect(updatedHandoff).not.toMatch(/--clove-[^:]+: #[0-9A-F]{6};/);

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(writeClipboardText).toHaveBeenCalledWith(updatedHandoff));
  });

  it("offers a safe reset for a bad share state", () => {
    render(<Workbench initialError="This share link is incomplete or invalid." />);
    expect(screen.getByRole("alert")).toHaveTextContent("invalid");
    fireEvent.click(screen.getByRole("button", { name: /clear link/i }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("uses clear toolbar labels, order, and copy confirmation", async () => {
    render(<Workbench />);
    expect(screen.getByLabelText("Harmony")).toHaveTextContent("Free");
    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();

    const shortcuts = screen.getByRole("button", { name: "Shortcuts" });
    const saved = screen.getByRole("button", { name: /open 0 saved palettes/i });
    expect(shortcuts.compareDocumentPosition(saved) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const color = (screen.getByLabelText("Color 1") as HTMLInputElement).value;
    const copy = screen.getByRole("button", { name: `Copy ${color}` });
    fireEvent.click(copy);
    await waitFor(() => expect(copy).toHaveAttribute("data-copy-state", "copied"));
    expect(writeClipboardText).toHaveBeenCalledWith(color);
    expect(screen.getByText(`${color} copied.`)).toBeInTheDocument();
  });

  it("restores the current working palette after a remount", async () => {
    const firstRender = render(<Workbench />);
    const firstColor = screen.getByLabelText("Color 1");
    fireEvent.change(firstColor, { target: { value: "#123456" } });
    fireEvent.blur(firstColor);

    await waitFor(() => {
      expect(window.localStorage.getItem(CURRENT_PALETTE_STORAGE_KEY)).toContain("#123456");
    });

    firstRender.unmount();
    render(<Workbench />);
    await waitFor(() => expect(screen.getByLabelText("Color 1")).toHaveValue("#123456"));
  });
});
