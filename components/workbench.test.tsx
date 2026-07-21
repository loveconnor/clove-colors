import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    fireEvent.click(screen.getByRole("button", { name: /make it usable/i }));
    expect(screen.getByRole("heading", { name: /eight coordinated ramps/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /contrast is checked in context/i })).toBeInTheDocument();
  });

  it("offers a safe reset for a bad share state", () => {
    render(<Workbench initialError="This share link is incomplete or invalid." />);
    expect(screen.getByRole("alert")).toHaveTextContent("invalid");
    fireEvent.click(screen.getByRole("button", { name: /reset palette/i }));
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
