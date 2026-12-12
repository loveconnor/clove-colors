import { expect, test } from "@playwright/test";

test("Try as theme repaints the site, follows edits and restores the original colors", async ({ page }) => {
  await page.goto("/?v=1&h=free&colors=002331-00515A-498AF5-FAAA86-F4F1DE");
  const toggle = page.locator(".palette-preview-toggle");
  const body = page.locator("body");
  const generate = page.locator(".generate-button");
  const field = page.getByLabel("Harmony", { exact: true });
  const swatch = page.locator(".workbench-swatch").first();
  const ink = "rgb(0, 35, 49)";
  const action = "rgb(0, 81, 90)";
  await expect(swatch).toHaveCSS("background-color", ink);
  await expect(toggle.locator("i").first()).toHaveCSS("background-color", ink);

  await toggle.click();
  await page.mouse.move(0, 0);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(body).not.toHaveCSS("background-color", "rgb(251, 251, 250)");
  await expect(body).toHaveCSS("color", ink);
  await expect(generate).toHaveCSS("background-color", action);
  await expect(field).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(swatch).toHaveCSS("background-color", ink);
  const surface = await field.evaluate(el => getComputedStyle(el).backgroundColor);
  await expect(swatch).toHaveCSS("color", surface);
  await expect(page.locator(".brand-glyph i").first()).toHaveCSS("background-color", ink);
  await page.getByRole("button", { name: /Open 0 saved palettes/ }).click();
  await expect(page.locator(".saved-palettes-sheet")).toHaveCSS("background-color", surface);
  await page.keyboard.press("Escape");

  const first = page.getByLabel("Color 1", { exact: true });
  await first.fill("#320A26");
  await first.press("Enter");
  await expect(body).toHaveCSS("color", "rgb(50, 10, 38)");
  // Reopen the working palette without the original share URL.
  await page.goto("/");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(body).toHaveCSS("color", "rgb(50, 10, 38)");
  await toggle.click();
  await page.mouse.move(0, 0);
  await expect(body).toHaveCSS("background-color", "rgb(251, 251, 250)");
  await expect(generate).toHaveCSS("background-color", "rgb(25, 26, 27)");
  await expect(field).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(swatch).toHaveCSS("background-color", "rgb(50, 10, 38)");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(body).toHaveCSS("color", "rgb(25, 26, 27)");
});

test("theme reaches Explore, filter menus, detail, Visualize and docs without repainting palette data", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try as theme" }).click();
  const action = "rgb(36, 106, 115)";
  const ink = "rgb(23, 42, 58)";
  await expect(page.locator(".generate-button")).toHaveCSS("background-color", action);
  const surface = await page.getByLabel("Harmony", { exact: true }).evaluate(el => getComputedStyle(el).backgroundColor);
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByText("Explore").click();
  await expect(page.getByRole("button", { name: "All", exact: true })).toHaveCSS("background-color", action);
  await page.getByRole("button", { name: "Filters" }).click();
  await expect(page.getByRole("dialog", { name: "Filters" })).toHaveCSS("background-color", surface);
  await expect(page.getByRole("button", { name: "Show 24 themes" })).toHaveCSS("background-color", action);
  await page.keyboard.press("Escape");
  await page.getByRole("heading", { name: "Night Transit" }).click();
  const preview = page.getByRole("link", { name: "Preview dashboard", exact: true });
  await expect(preview).toHaveCSS("background-color", action);
  await expect(page.locator(".palette-values button").first()).toHaveCSS("background-color", "rgb(11, 16, 32)");
  await preview.click();
  await expect(page.getByRole("link", { name: "Edit palette" })).toHaveCSS("background-color", action);
  await expect(page.locator(".preview-frame")).toHaveAttribute("data-theme", "dark");
  await nav.getByText("MCP docs").click();
  await expect(page.locator(".code-example").first()).toHaveCSS("background-color", surface);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", ink);
  const key = page.locator(".example-key").first();
  const themedKey = await key.evaluate(el => getComputedStyle(el).color);
  await page.getByRole("button", { name: "Theme on" }).click();
  await expect(key).not.toHaveCSS("color", themedKey);
  await expect(page.locator(".code-example").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
});
