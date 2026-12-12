import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("generator to system to visualizer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /palette generator/i })).toBeVisible();
  await page.getByLabel("Harmony").click();
  await page.getByRole("option", { name: "analogous" }).click();
  await expect(page.getByLabel("Harmony")).toContainText("Analogous");
  const first = page.getByLabel("Color 1");
  const before = await first.inputValue();
  await page.getByRole("button", { name: new RegExp(`Lock ${before}`, "i") }).click();
  await page.getByRole("button", { name: /generate/i }).click();
  await expect(first).toHaveValue(before);
  await page.getByRole("button", { name: /view color system/i }).click();
  await page.getByRole("tab", { name: /contrast/i }).click();
  await expect(page.getByRole("heading", { name: /contrast checks/i })).toBeVisible();
  await page.getByRole("link", { name: /open visualizer/i }).click();
  await expect(page.getByRole("heading", { name: "Palette visualizer" })).toBeVisible();
  await page.getByRole("tab", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Visits by date" })).toBeVisible();
});

test("system ramp labels remain visible and failing pairs can be repaired", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /view color system/i }).click();

  const firstRamp = page.locator(".ramp-row").first();
  const firstLabel = firstRamp.locator(".ramp-step").first();
  const secondRampSwatch = page.locator(".ramp-row").nth(1).locator(".ramp-swatch").first();
  const [labelBox, nextSwatchBox] = await Promise.all([firstLabel.boundingBox(), secondRampSwatch.boundingBox()]);
  expect(labelBox).not.toBeNull();
  expect(nextSwatchBox).not.toBeNull();
  expect(labelBox!.y + labelBox!.height).toBeLessThanOrEqual(nextSwatchBox!.y);

  await page.getByRole("tab", { name: /export/i }).click();
  const originalHandoff = await page.getByLabel("Export preview").textContent();
  await page.getByRole("tab", { name: /contrast/i }).click();
  for (const panel of await page.locator(".contrast-panel").all()) {
    const first = panel.locator(".contrast-row").first();
    await expect(first).toContainText("Fail, ratio");
    await expect(first).toContainText("Min 3:1");
  }
  await page.getByRole("button", { name: /fix \d+ pairs/i }).click();
  await expect(page.getByText("All tested pairs pass. Export values updated.")).toBeVisible();
  await expect(page.locator(".contrast-row").filter({ hasText: "Fail, ratio" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Undo fixes" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: /export/i }).click();
  await page.locator(".export-preview summary").click();
  await expect(page.getByLabel("Export preview")).toBeVisible();
  const preview = page.getByLabel("Export preview");
  const firstPage = await preview.innerText();
  const jump = page.getByRole("textbox", { name: "Go to export page" });
  await jump.fill("3");
  await jump.press("Enter");
  await expect(jump).toHaveValue("3");
  await expect.poll(() => preview.innerText()).not.toBe(firstPage);
  const updatedHandoff = await preview.textContent();
  expect(updatedHandoff).not.toBe(originalHandoff);
  expect(updatedHandoff).toContain("oklch(");
  expect(updatedHandoff).not.toMatch(/--clove-[^:]+: #[0-9A-F]{6};/);
  const accessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(accessibility.violations).toEqual([]);

  const cssDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const cssDownload = await cssDownloadPromise;
  const cssPath = await cssDownload.path();
  expect(cssDownload.suggestedFilename()).toBe("clove-colors.css");
  expect(cssPath).not.toBeNull();
  expect(await readFile(cssPath!, "utf8")).toBe(updatedHandoff);

  await page.getByLabel("Format").click();
  await page.getByRole("option", { name: "CSS variables (Hex)" }).click();
  const hexHandoff = await page.getByLabel("Export preview").textContent();
  expect(hexHandoff).toMatch(/--clove-[^:]+: #[0-9A-F]{6};/);
  expect(hexHandoff).not.toContain("oklch(");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "PNG", exact: true }).click();
  const pngDownload = await downloadPromise;
  const pngPath = await pngDownload.path();
  expect(pngDownload.suggestedFilename()).toBe("clove-colors-palette.png");
  expect(pngPath).not.toBeNull();
  const png = await readFile(pngPath!);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(3840);
  expect(png.readUInt32BE(20)).toBe(2160);
});

test("explore to palette detail to generator", async ({ page }) => {
  await page.goto("/explore");
  await page.getByLabel("Search").fill("signal garden");
  const signalGarden = page.getByRole("link", { name: /^signal garden/i });
  await expect(signalGarden.locator(".palette-card__arrow")).toBeVisible();
  await expect(signalGarden).not.toContainText("↗");
  await signalGarden.click();
  await expect(page.getByRole("heading", { name: "Signal Garden" })).toBeVisible();
  await page.getByRole("link", { name: /open in generator/i }).click();
  await expect(page.getByText("Shared palette loaded.")).toBeAttached();
});

test("core home has no detectable WCAG A/AA violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
});

test("invalid future share state preserves recovery", async ({ page }) => {
  await page.goto("/?v=999&colors=FFFFFF-000000-FF0000");
  await expect(page.locator(".notice--error")).toContainText("newer format");
  await expect(page).toHaveURL(/v=999/);
  await page.getByRole("button", { name: /clear link/i }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("working and named saved palettes persist in the browser", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();

  const firstColor = page.getByLabel("Color 1");
  await firstColor.fill("#123456");
  await firstColor.press("Enter");
  await page.reload();
  await expect(page.getByLabel("Color 1")).toHaveValue("#123456");

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Saved palettes" })).toBeVisible();
  const paletteName = page.getByLabel("Palette name");
  await expect(paletteName).not.toHaveValue(/Palette \d+/);
  await paletteName.fill("Brand launch");
  await paletteName.press("Enter");
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByLabel("Color 1").fill("#654321");
  await page.getByLabel("Color 1").press("Enter");
  await page.goto("/visualize");
  await page.getByRole("link", { name: "Edit palette" }).click();
  await expect(page.getByLabel("Color 1")).toHaveValue("#654321");

  await page.getByRole("button", { name: /open 1 saved palette/i }).click();
  await expect(page.getByLabel("Palette name")).toHaveValue("Brand launch");
  await page.getByRole("button", { name: "Load" }).click();
  await expect(page.getByLabel("Color 1")).toHaveValue("#123456");
  await page.reload();
  await expect(page.getByLabel("Color 1")).toHaveValue("#123456");
});

test("header stays aligned when switching between short and long pages", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 1512, height: 960 });
  await page.goto("/");
  // Exercise scrollbars that take up space even on hosts with overlay scrollbars.
  if (!isMobile) await page.addStyleTag({ content: "html::-webkit-scrollbar { width: 16px }" });
  await page.evaluate(() => document.fonts.ready);

  const positions = () => page.locator(".brand-mark, .site-nav a, .palette-preview-toggle").evaluateAll(
    items => items.map(item => {
      const { x, width } = item.getBoundingClientRect();
      return { x, width };
    }),
  );
  const initial = await positions();
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  for (const name of ["Explore", "Visualize", "MCP docs", "Generator"]) {
    const link = nav.getByRole("link", { name });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    expect(await positions(), name).toEqual(initial);
  }
});

test("each screen fits the viewport without nested scroll areas", async ({ page }) => {
  const checkScroll = async () => {
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.evaluate(() => {
      const nested = Array.from(document.querySelectorAll<HTMLElement>("main, main *")).filter(node =>
        node.clientHeight && node.scrollHeight > node.clientHeight + 1 && ["auto", "scroll"].includes(getComputedStyle(node).overflowY));
      return {
        nested: nested.map(node => node.className),
        horizontal: document.documentElement.scrollWidth - window.innerWidth,
        vertical: document.documentElement.scrollHeight - window.innerHeight,
      };
    })).toEqual({ nested: [], horizontal: 0, vertical: 0 });
  };

  for (const route of ["/explore", "/palettes/signal-garden", "/docs/mcp", "/visualize", "/"]) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    await checkScroll();
    if (route === "/visualize") {
      for (const name of ["Dashboard", "App"]) {
        await page.getByRole("tab", { name, exact: true }).click();
        await checkScroll();
      }
    }
  }
  await page.getByRole("button", { name: /view color system/i }).click();
  await checkScroll();
  await page.getByRole("tab", { name: /contrast/i }).click();
  await checkScroll();
  await page.getByRole("tab", { name: /export/i }).click();
  await page.locator(".export-preview summary").click();
  await checkScroll();
  await page.locator(".export-preview summary").click();
  await page.getByLabel("Format").click();
  await page.getByRole("option", { name: "SVG primary ramp" }).click();
  await checkScroll();
});

test("MCP docs show one linked section at a time without scrolling", async ({ page }) => {
  await page.goto("/docs/mcp");
  for (const topic of ["tools", "example", "resources", "limits", "connect"]) {
    const link = page.locator(`.docs-nav [href="#${topic}"]`);
    expect(await link.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "location");
    await expect(page.locator(".docs-section:visible")).toHaveCount(1);
    const section = page.locator(`#${topic}`);
    await expect(section).toBeInViewport();
    const summary = section.locator("summary").first();
    if (await summary.isVisible()) await summary.click();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
  }
});

test("MCP configuration copies the selected server without line numbers", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/mcp");
  const config = page.locator("#connect");
  for (const [environment, url] of [
    ["Hosted", "https://colors.connorlove.com/api/mcp"],
    ["Local", "http://localhost:3000/api/mcp"],
  ]) {
    await config.getByRole("tab", { name: environment }).click();
    await config.getByRole("button", { name: "Copy", exact: true }).click();
    await expect(config.getByRole("button", { name: "Copied" })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(await config.locator("pre").textContent());
    expect(JSON.parse(copied)).toEqual({ mcpServers: { "clove-colors": { url } } });
  }
});

test("visualizer templates use the palette", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop layout is covered in the desktop project.");
  await page.setViewportSize({ width: 2048, height: 1076 });
  await page.goto("/visualize");

  const frame = page.locator(".preview-frame");
  await expect(frame).toBeVisible();
  const tabHeights = await page.locator(".template-tabs").evaluate((list) => ({
    listHeight: list.getBoundingClientRect().height,
    triggerHeights: Array.from(list.querySelectorAll<HTMLElement>("[role='tab']"), (trigger) => trigger.getBoundingClientRect().height),
  }));
  expect(tabHeights.listHeight).toBe(44);
  expect(new Set(tabHeights.triggerHeights)).toEqual(new Set([38]));

  // The HonestUI controls inside the frame are painted with the palette's action role.
  await page.getByRole("button", { name: "View theme colors" }).click();
  const action = await page.locator(".visualizer-legend li", { hasText: "Action" }).locator("code").innerText();
  const accent = await frame.evaluate((element) => getComputedStyle(element).getPropertyValue("--hui-color-background-accent-emphasis").trim());
  expect(accent.toUpperCase()).toBe(action);
  await page.keyboard.press("Escape");

  await expect(frame.getByRole("heading", { level: 1 })).toBeVisible();

  await page.getByRole("tab", { name: "Dashboard", exact: true }).click();
  await expect(frame.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "App", exact: true }).click();
  await expect(frame.getByRole("heading", { name: "Side A" })).toBeVisible();
});

test("curated themes open matching previews without replacing the working palette", async ({ page }) => {
  await page.goto("/");
  const first = page.getByLabel("Color 1", { exact: true });
  await first.fill("#123456");
  await first.press("Enter");
  for (const [type, theme] of [["Website", "Oxide Ledger"], ["Dashboard", "Night Transit"], ["App", "Signal Garden"]]) {
    await page.goto("/explore");
    await page.getByRole("button", { name: type + "s", exact: true }).click();
    await expect(page.locator(".palette-card").first()).toContainText(type);
    await page.getByRole("link", { name: new RegExp(`^Preview ${theme}`) }).click();
    await expect(page.getByRole("tab", { name: type, exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: theme })).toBeVisible();
    if (type === "Dashboard") await expect(page.locator(".preview-frame")).toHaveAttribute("data-theme", "dark");
  }
  await page.goto("/");
  await expect(first).toHaveValue("#123456");
});

test("theme detail opens a dashboard and supports editing", async ({ page }) => {
  await page.goto("/palettes/night-transit");
  const preview = page.getByRole("link", { name: "Preview dashboard", exact: true });
  await expect(preview).toHaveCSS("color", "rgb(255, 255, 255)");
  await preview.click();
  await expect(page.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("link", { name: "Edit palette" }).click();
  await expect(page.getByLabel("Color 1")).toHaveValue("#0B1020");
});

test("compact palette controls fit and move colors at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await expect(page.getByLabel("Harmony")).toContainText("Free");
  const first = page.getByLabel("Color 1", { exact: true });
  const value = await first.inputValue();
  await page.getByRole("button", { name: `More options for ${value}` }).click();
  await page.getByRole("menuitem", { name: "Move later" }).click();
  await expect(page.getByLabel("Color 2")).toHaveValue(value);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(first).toHaveValue(value);

  for (const count of [3, 10]) {
    const stepper = page.getByRole("button", { name: count === 3 ? "Remove last color" : "Add color" });
    for (let i = 0; i < (count === 3 ? 2 : 7); i++) await stepper.click();
    await expect(stepper).toBeDisabled();
    await expect(page.locator(".workbench-swatch")).toHaveCount(count);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect(await page.locator(".swatch-value input").evaluateAll(inputs => inputs.every(input => input.scrollWidth <= input.clientWidth + 1))).toBe(true);
  }
  await expect(page.getByLabel("Color 10", { exact: true })).toBeInViewport();
  const previous = page.getByRole("button", { name: "Previous colors page" });
  await previous.click();
  await expect(first).toBeInViewport();
  await expect(page.getByRole("button", { name: "Next colors page" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
});

test("theme filters stay anchored, update the count and restore keyboard focus", async ({ page }) => {
  await page.goto("/explore");
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.getByRole("button", { name: /^Filters/ });
  const grid = page.locator(".palette-grid");
  const before = await grid.boundingBox();
  await trigger.press("Enter");
  const popup = page.getByRole("dialog", { name: "Filters" });
  await expect(popup).toBeVisible();
  await expect(popup).toHaveCSS("opacity", "1");
  expect((await grid.boundingBox())!.y).toBe(before!.y);
  const anchor = (await trigger.boundingBox())!;
  const bounds = (await popup.boundingBox())!;
  expect(Math.abs(bounds.x + bounds.width - anchor.x - anchor.width)).toBeLessThan(2);
  const cool = popup.getByRole("button", { name: "Cool", exact: true });
  await cool.press("Space");
  await expect(cool).toHaveAttribute("aria-pressed", "true");
  await expect(popup.getByRole("button", { name: `Show ${await page.locator(".result-count").textContent()}` })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await popup.getByRole("button", { name: "Reset" }).click();
  await popup.getByRole("button", { name: "Show 24 themes" }).click();
  await expect(popup).toBeHidden();
  await expect(page.locator(".result-count")).toHaveText("24 themes");
  await expect(grid.locator("article").first()).toBeVisible();
});

test("filters recover from an empty combination", async ({ page }) => {
  await page.goto("/explore");
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("button", { name: "Blue", exact: true }).click();
  await page.getByRole("button", { name: "Show 4 themes" }).click();
  await page.getByLabel("Search", { exact: true }).fill("Signal Garden");
  await expect(page.getByRole("heading", { name: "No matching palettes" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator(".result-count")).toHaveText("24 themes");
  await expect(page.locator(".palette-card").first()).toBeVisible();
});

test("Offset browses projects and returns from the studio profile", async ({ page }) => {
  await page.goto("/visualize");
  await expect(page.getByRole("heading", { name: "Offset" })).toBeVisible();
  await page.getByRole("button", { name: "Next project" }).click();
  await expect(page.getByRole("heading", { name: "Common Ground" })).toBeVisible();
  await page.getByRole("button", { name: "Index", exact: true }).click();
  await page.getByRole("button", { name: /After Bloom/ }).click();
  await expect(page.getByRole("heading", { name: "After Bloom" })).toBeVisible();
  await page.getByRole("button", { name: "Studio", exact: true }).click();
  await page.getByRole("button", { name: "View projects" }).click();
  await expect(page.getByRole("button", { name: /In Motion/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "After Bloom" })).toBeVisible();
});

test("Explore artwork uses solid fills and opens a filterable Gauge report", async ({ page }) => {
  await page.goto("/explore");
  const next = page.getByRole("button", { name: "Next themes page" });
  const names = new Set<string>();
  await next.click();
  await expect(page.locator(".pager")).toContainText("2 of");
  await page.getByRole("button", { name: "Previous themes page" }).click();
  await expect(page.locator(".pager")).toContainText("1 of");
  for (let i = 0; i < 24; i++) {
    await expect(page.locator(".palette-art :is(linearGradient, radialGradient)")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
    for (const title of await page.locator(".palette-card h2").allTextContents()) {
      expect(names.has(title)).toBe(false);
      names.add(title);
    }
    if (await next.isDisabled()) break;
    await next.click();
    await expect(page.locator(".pager")).toContainText(`${i + 2} of`);
  }
  expect(names.size).toBe(24);
  await page.goto("/explore");
  for (const design of ["mini-gauge", "mini-studio", "mini-player"]) {
    await expect(page.locator("." + design).first()).toBeVisible();
  }
  await page.getByRole("link", { name: /Preview Night Transit/ }).click();
  await page.getByLabel("Date range", { exact: true }).click();
  await page.getByRole("option", { name: "Last 7 days" }).click();
  await page.getByRole("button", { name: /Page views/ }).click();
  const chart = page.getByRole("slider", { name: "Page views by date" });
  await chart.press("End");
  await expect(chart).toHaveAttribute("aria-valuetext", /Nov 30, .* Page views/);
  const breakdown = page.getByRole("button", { name: "Breakdown" });
  if (await breakdown.isVisible()) {
    await breakdown.click();
    await expect(page.getByRole("heading", { name: /Traffic sources/ })).toBeVisible();
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(chart).toBeVisible();
  }
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = await download;
  expect(csv.suggestedFilename()).toBe("gauge-7-days.csv");
  const rows = (await readFile((await csv.path())!, "utf8")).split("\n");
  expect(rows).toHaveLength(8);
  expect(rows[0]).toBe("Date,Visits,Page views,Signups,Orders");
  expect(rows[1]).toMatch(/^2026-11-24,/);
  expect(rows[7]).toMatch(/^2026-11-30,/);
});

test("Side A plays audio, seeks and filters the queue by liked tracks", async ({ page }) => {
  await page.goto("/visualize?palette=signal-garden");
  const audio = page.locator("audio");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Next track" }).click();
  await expect(page.getByRole("heading", { name: "Half Light" })).toBeVisible();
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const seek = page.getByRole("slider", { name: "Playback position" });
  await seek.press("PageUp");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(3);
  await seek.press("Home");
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBe(0);
  await page.getByRole("button", { name: "Repeat track" }).click();
  await expect(audio).toHaveJSProperty("loop", true);
  await page.getByRole("button", { name: "Like current track" }).click();
  const tracks = page.getByRole("button", { name: "Tracks", exact: true });
  if (await tracks.isVisible()) await tracks.click();
  await page.getByRole("button", { name: /Liked/ }).click();
  const library = page.getByRole("region", { name: "Track library" });
  await expect(library.getByRole("listitem")).toHaveCount(1);
  await expect(library.getByRole("button", { name: /Play Half Light/ })).toBeVisible();
});

test("returning to Explore restores search, layout and filters", async ({ page }) => {
  await page.goto("/explore");
  await page.getByRole("button", { name: "Dashboards" }).click();
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("button", { name: "Cool", exact: true }).click();
  await page.keyboard.press("Escape");
  const search = page.getByLabel("Search", { exact: true });
  await search.fill("night");
  await page.getByRole("link", { name: /Preview Night Transit/ }).click();
  await expect(page.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
  await page.goBack();
  await expect(search).toHaveValue("night");
  await expect(page.getByRole("button", { name: "Dashboards" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".filter-trigger")).toContainText("1");
  await expect(page.locator(".palette-card")).toHaveCount(2);
  await page.reload();
  await expect(search).toHaveValue("night");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toBeFocused();
});

test("preview mode and layout survive refresh and a role copies its own value", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/visualize?palette=oxide-ledger");
  await page.getByRole("tab", { name: "Dashboard" }).click();
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await page.reload();
  await expect(page.locator(".preview-frame")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("tab", { name: "Dashboard" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "View theme colors" }).click();
  const action = page.getByRole("button", { name: /Copy Action/i });
  const hex = await action.locator("code").innerText();
  await action.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(hex);
  await expect(page.locator(".visualizer-legend [role=status]")).toHaveText(hex + " copied.");
});
