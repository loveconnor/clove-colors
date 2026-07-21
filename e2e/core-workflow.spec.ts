import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("generator to system to visualizer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /build color that survives/i })).toBeVisible();
  await page.getByLabel("Harmony").click();
  await page.getByRole("option", { name: "analogous" }).click();
  await expect(page.getByLabel("Harmony")).toContainText("Analogous");
  const first = page.getByLabel("Color 1");
  const before = await first.inputValue();
  await page.getByRole("button", { name: new RegExp(`Lock ${before}`, "i") }).click();
  await page.getByRole("button", { name: /generate/i }).click();
  await expect(first).toHaveValue(before);
  await page.getByRole("button", { name: /make it usable/i }).click();
  await expect(page.getByRole("heading", { name: /contrast is checked in context/i })).toBeVisible();
  await page.getByRole("link", { name: /open visualizer/i }).click();
  await expect(page.getByRole("heading", { name: "Palette visualizer" })).toBeVisible();
  await page.getByRole("tab", { name: "dashboard" }).click();
  await expect(page.getByRole("heading", { name: /good afternoon/i })).toBeVisible();
});

test("system ramp labels remain visible and failing pairs can be repaired", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /make it usable/i }).click();

  const firstRamp = page.locator(".ramp-row").first();
  const firstLabel = firstRamp.locator(".ramp-step").first();
  const secondRampSwatch = page.locator(".ramp-row").nth(1).locator(".ramp-swatch").first();
  const [labelBox, nextSwatchBox] = await Promise.all([firstLabel.boundingBox(), secondRampSwatch.boundingBox()]);
  expect(labelBox).not.toBeNull();
  expect(nextSwatchBox).not.toBeNull();
  expect(labelBox!.y + labelBox!.height).toBeLessThanOrEqual(nextSwatchBox!.y);

  const originalHandoff = await page.getByLabel("Export preview").textContent();
  await page.getByRole("button", { name: /fix \d+ pairs/i }).click();
  await expect(page.getByText("All tested role pairs meet their stated threshold. Handoff values updated.")).toBeVisible();
  await expect(page.locator('.contrast-row [data-variant="destructive"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Undo fixes" })).toHaveAttribute("aria-pressed", "true");
  const updatedHandoff = await page.getByLabel("Export preview").textContent();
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
  const signalGarden = page.getByRole("link", { name: /signal garden/i });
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
  await page.getByRole("button", { name: /reset palette/i }).click();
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

test("desktop routes stay inside the viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop containment is covered in the desktop project.");
  await page.setViewportSize({ width: 1280, height: 640 });

  const expectNoPageScroll = async () => {
    const dimensions = await page.evaluate(() => ({
      clientHeight: document.scrollingElement?.clientHeight ?? 0,
      scrollHeight: document.scrollingElement?.scrollHeight ?? 0,
    }));
    expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.clientHeight + 1);
  };

  for (const route of ["/", "/explore", "/palettes/signal-garden", "/visualize", "/docs/mcp"]) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    await expectNoPageScroll();
  }

  await page.goto("/");
  await page.getByRole("button", { name: /make it usable/i }).click();
  await expect(page.getByRole("heading", { name: /contrast is checked in context/i })).toBeVisible();
  await expectNoPageScroll();
});

test("MCP docs use the viewport scrollbar and usable section navigation", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop layout is covered in the desktop project.");
  await page.setViewportSize({ width: 1600, height: 720 });
  await page.goto("/docs/mcp");

  const layout = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>(".docs-shell");
    const article = document.querySelector<HTMLElement>(".docs-body");
    if (!shell || !article) throw new Error("Docs layout was not rendered");

    return {
      articleOverflow: getComputedStyle(article).overflowY,
      shellOverflow: getComputedStyle(shell).overflowY,
      shellRight: shell.getBoundingClientRect().right,
      shellScrollable: shell.scrollHeight > shell.clientHeight,
      viewportWidth: window.innerWidth,
    };
  });

  expect(layout.shellOverflow).toBe("auto");
  expect(layout.articleOverflow).toBe("visible");
  expect(layout.shellRight).toBe(layout.viewportWidth);
  expect(layout.shellScrollable).toBe(true);

  const toolsLink = page.getByRole("link", { name: "Tools", exact: true });
  expect(await toolsLink.evaluate((link) => link.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await toolsLink.click();
  await expect(page).toHaveURL(/#tools$/);
  await expect(page.locator("#tools")).toBeInViewport();
});

test("visualizer templates fill the desktop preview canvas", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop layout is covered in the desktop project.");
  await page.setViewportSize({ width: 2048, height: 1076 });
  await page.goto("/visualize");

  const frame = page.locator(".preview-frame");
  const fillRatio = async (selector: string) =>
    page.evaluate((targetSelector) => {
      const previewFrame = document.querySelector<HTMLElement>(".preview-frame");
      const preview = document.querySelector<HTMLElement>(targetSelector);
      if (!previewFrame || !preview) throw new Error("Visualizer preview was not rendered");
      return preview.getBoundingClientRect().height / previewFrame.getBoundingClientRect().height;
    }, selector);

  await expect(frame).toBeVisible();
  const tabHeights = await page.locator(".template-tabs").evaluate((list) => {
    return {
      listHeight: list.getBoundingClientRect().height,
      triggerHeights: Array.from(list.querySelectorAll<HTMLElement>("[role='tab']"), (trigger) => trigger.getBoundingClientRect().height),
    };
  });
  expect(tabHeights.listHeight).toBe(44);
  expect(new Set(tabHeights.triggerHeights)).toEqual(new Set([38]));
  expect(await fillRatio(".marketing-preview")).toBeGreaterThanOrEqual(0.99);

  await page.getByRole("tab", { name: "dashboard", exact: true }).click();
  expect(await fillRatio(".dashboard-preview")).toBeGreaterThanOrEqual(0.99);
  expect(await page.locator(".chart-card").evaluate((chart) => chart.getBoundingClientRect().height)).toBeGreaterThan(250);

  await page.getByRole("tab", { name: "Mobile settings", exact: true }).click();
  expect(await fillRatio(".mobile-preview")).toBeGreaterThanOrEqual(0.99);
  expect(await fillRatio(".phone-shell")).toBeGreaterThan(0.7);
});

test("explore and palette detail share the desktop content edge", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium", "Desktop alignment is covered in the desktop project.");
  await page.setViewportSize({ width: 2048, height: 1076 });

  await page.goto("/explore");
  const exploreEdges = await page.evaluate(() => {
    const description = document.querySelector<HTMLElement>(".explore-page .page-intro > p");
    const filters = document.querySelector<HTMLElement>(".filter-panel");
    if (!description || !filters) throw new Error("Explore layout was not rendered");
    return {
      descriptionRight: description.getBoundingClientRect().right,
      filtersRight: filters.getBoundingClientRect().right,
    };
  });
  expect(Math.abs(exploreEdges.descriptionRight - exploreEdges.filtersRight)).toBeLessThanOrEqual(1);

  await page.goto("/palettes/night-transit");
  const previewLink = page.getByRole("link", { name: "Preview interfaces", exact: true });
  await expect(previewLink).toBeVisible();
  await expect(previewLink).toHaveCSS("color", "rgb(255, 255, 255)");

  const detailLayout = await page.evaluate(() => {
    const strip = document.querySelector<HTMLElement>(".palette-detail-page > .palette-strip");
    const layout = document.querySelector<HTMLElement>(".palette-detail-page .detail-layout");
    const aside = document.querySelector<HTMLElement>(".palette-detail-page .detail-aside");
    if (!strip || !layout || !aside) throw new Error("Palette detail layout was not rendered");
    return {
      asideHeight: aside.getBoundingClientRect().height,
      bottomGap: document.querySelector<HTMLElement>(".palette-detail-page")!.getBoundingClientRect().bottom - layout.getBoundingClientRect().bottom,
      layoutHeight: layout.getBoundingClientRect().height,
      stripHeight: strip.getBoundingClientRect().height,
    };
  });
  expect(detailLayout.stripHeight).toBeGreaterThanOrEqual(500);
  expect(detailLayout.bottomGap).toBeLessThanOrEqual(20);
  expect(detailLayout.asideHeight).toBeLessThanOrEqual(detailLayout.layoutHeight);
});
