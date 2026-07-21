import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { buildTheme, checkContrast, createPaletteRecipe } from "@/lib/color/engine";
import { exportTheme } from "@/lib/color/exports";
import { buildThemeInputSchema, contrastInputSchema, exportTokensInputSchema, generatePaletteInputSchema, searchPalettesInputSchema } from "@/lib/color/schemas";
import { getPalette, searchPalettes } from "@/lib/palettes";

export const runtime = "nodejs";
export const maxDuration = 15;
const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_RESPONSE_BYTES = 256 * 1024;

function toolResult(summary: string, data: Record<string, unknown>) {
  const structuredContent = { schemaVersion: 1, ...data };
  if (new TextEncoder().encode(JSON.stringify(structuredContent)).byteLength > MAX_RESPONSE_BYTES) {
    throw new Error("The result exceeds the 256 KB response limit. Request fewer results.");
  }
  return { content: [{ type: "text" as const, text: summary }], structuredContent };
}

const handler = createMcpHandler((server) => {
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

  server.registerTool("generate_palette", {
    title: "Generate palette",
    description: "Create a deterministic sRGB palette from a versioned harmony recipe and seed.",
    inputSchema: generatePaletteInputSchema,
    outputSchema: { schemaVersion: z.literal(1), recipe: z.record(z.unknown()) },
    annotations,
  }, async (input) => {
    const recipe = createPaletteRecipe(input.count, input.harmony, input.seed, input.lockedColors);
    return toolResult(`Generated ${recipe.colors.length} ${recipe.harmony} colors with seed ${recipe.seed}.`, { recipe });
  });

  server.registerTool("build_theme", {
    title: "Build theme",
    description: "Convert 3–10 colors into ramps, semantic light/dark modes, and pair-level WCAG results.",
    inputSchema: buildThemeInputSchema,
    outputSchema: { schemaVersion: z.literal(1), theme: z.record(z.unknown()) },
    annotations,
  }, async ({ colors, assignments }) => {
    const theme = buildTheme(colors, assignments);
    return toolResult(`Built a light/dark theme; ${theme.unresolvedViolations.length} checked pairs need attention.`, { theme });
  });

  server.registerTool("check_contrast", {
    title: "Check contrast",
    description: "Evaluate supplied foreground/background pairs using WCAG 2.2 contrast ratios.",
    inputSchema: contrastInputSchema,
    outputSchema: { schemaVersion: z.literal(1), results: z.array(z.record(z.unknown())) },
    annotations,
  }, async ({ pairs }) => {
    const results = pairs.map((pair, index) => ({ id: pair.label ?? `pair-${index + 1}`, ...checkContrast(pair.foreground, pair.background, pair.threshold) }));
    const passing = results.filter((result) => result.passes).length;
    return toolResult(`${passing} of ${results.length} supplied pairs meet their stated threshold.`, { results });
  });

  server.registerTool("search_palettes", {
    title: "Search curated palettes",
    description: "Search Clove Colors' original curated library by text and measurable palette properties.",
    inputSchema: searchPalettesInputSchema,
    outputSchema: { schemaVersion: z.literal(1), palettes: z.array(z.record(z.unknown())) },
    annotations,
  }, async (input) => {
    const palettes = searchPalettes(input).map((palette) => ({ slug: palette.slug, name: palette.name, colors: palette.recipe.colors, tags: palette.tags, usageNote: palette.usageNote, properties: palette.properties, provenance: palette.provenance }));
    return toolResult(`Found ${palettes.length} original curated palette${palettes.length === 1 ? "" : "s"}.`, { palettes });
  });

  server.registerTool("export_tokens", {
    title: "Export color tokens",
    description: "Build a theme and return CSS, Tailwind v4, DTCG 2025.10, or plain JSON output.",
    inputSchema: exportTokensInputSchema,
    outputSchema: { schemaVersion: z.literal(1), format: z.string(), output: z.string() },
    annotations,
  }, async ({ colors, format }) => {
    const output = exportTheme(buildTheme(colors), format);
    return toolResult(`Exported ${format} tokens from ${colors.length} source colors.`, { format, output });
  });

  server.registerResource("curated-palette", new ResourceTemplate("clove://palettes/{slug}", {
    list: undefined,
    complete: { slug: (value) => searchPalettes({ query: value, limit: 24 }).map((palette) => palette.slug!) },
  }), { title: "Curated palette", description: "An original Clove Colors palette with provenance and usage guidance.", mimeType: "application/json" }, async (uri, variables) => {
    const slug = String(variables.slug);
    const palette = getPalette(slug);
    if (!palette) throw new Error(`Palette “${slug}” was not found.`);
    return { contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(palette, null, 2) }] };
  });

  server.registerResource("color-model", "clove://docs/color-model", { title: "Clove Colors color model", description: "How the shared engine handles color and accessibility.", mimeType: "text/markdown" }, async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: "# Clove Colors color model\n\nColors are parsed and normalized in OKLCH, mapped to the sRGB gamut using Culori's CSS Color 4-style gamut mapping, and serialized as uppercase HEX fallbacks plus OKLCH values in exports. Contrast results use WCAG 2.2 ratios for each rendered foreground/background pair; Clove Colors does not assign an accessibility label to a whole palette." }] }));
}, { serverInfo: { name: "clove-colors", version: "1.0.0" } }, { basePath: "/api", maxDuration: 15, verboseLogs: false, disableSse: true });

async function withLimits(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    const allowedOrigins = new Set([new URL(request.url).origin]);
    if (process.env.NEXT_PUBLIC_SITE_URL) allowedOrigins.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? "https";
    if (forwardedHost) allowedOrigins.add(`${forwardedProto}://${forwardedHost}`);
    if (!allowedOrigins.has(origin)) {
      return Response.json({ jsonrpc: "2.0", error: { code: -32002, message: "Origin is not allowed." }, id: null }, { status: 403 });
    }
  }
  if (request.method === "POST") {
    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_REQUEST_BYTES || (await request.clone().arrayBuffer()).byteLength > MAX_REQUEST_BYTES) {
      return Response.json({ jsonrpc: "2.0", error: { code: -32001, message: "Request body exceeds 64 KB." }, id: null }, { status: 413 });
    }
  }
  const response = await handler(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const GET = withLimits;
export const POST = withLimits;
export const DELETE = withLimits;
