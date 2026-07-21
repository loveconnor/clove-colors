import { expect, test, type APIRequestContext } from "@playwright/test";

const headers = { accept: "application/json, text/event-stream", "content-type": "application/json" };

async function rpc(request: APIRequestContext, id: number, method: string, params: Record<string, unknown> = {}) {
  const response = await request.post("/api/mcp", { headers, data: { jsonrpc: "2.0", id, method, params } });
  const text = await response.text();
  const dataLine = text.split("\n").find((line) => line.startsWith("data: "));
  return { response, message: dataLine ? JSON.parse(dataLine.slice(6)) : JSON.parse(text) };
}

test("MCP discovers the five bounded read-only tools", async ({ request }) => {
  const initialized = await rpc(request, 1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "clove-tests", version: "1" } });
  expect(initialized.message.result.protocolVersion).toBe("2025-11-25");
  const listed = await rpc(request, 2, "tools/list");
  expect(listed.message.result.tools.map((tool: { name: string }) => tool.name)).toEqual(["generate_palette", "build_theme", "check_contrast", "search_palettes", "export_tokens"]);
  for (const tool of listed.message.result.tools) expect(tool.annotations.readOnlyHint).toBe(true);
});

test("MCP tools and resources return schema-versioned structured content", async ({ request }) => {
  const colors = ["#102A43", "#1F7A5B", "#7BC47F", "#F5C451", "#F7F3E8"];
  const calls = [
    { name: "generate_palette", arguments: { count: 10, harmony: "triadic", seed: 42 } },
    { name: "build_theme", arguments: { colors } },
    { name: "check_contrast", arguments: { pairs: Array.from({ length: 24 }, (_, index) => ({ foreground: index % 2 ? "#111" : "#fff", background: index % 2 ? "#fff" : "#111", threshold: 4.5 })) } },
    { name: "search_palettes", arguments: { limit: 24 } },
    { name: "export_tokens", arguments: { colors, format: "dtcg" } },
  ];
  for (const [index, call] of calls.entries()) {
    const result = await rpc(request, index + 10, "tools/call", call);
    expect(result.response.ok()).toBe(true);
    expect(result.message.result.structuredContent.schemaVersion).toBe(1);
  }
  const templates = await rpc(request, 30, "resources/templates/list");
  expect(templates.message.result.resourceTemplates[0].uriTemplate).toBe("clove://palettes/{slug}");
  const palette = await rpc(request, 31, "resources/read", { uri: "clove://palettes/signal-garden" });
  expect(palette.message.result.contents[0].text).toContain("Signal Garden");
  const model = await rpc(request, 32, "resources/read", { uri: "clove://docs/color-model" });
  expect(model.message.result.contents[0].text).toContain("OKLCH");
});

test("MCP rejects oversized and cross-origin browser requests", async ({ request }) => {
  const oversized = await request.post("/api/mcp", { headers, data: { jsonrpc: "2.0", id: 1, method: "tools/list", params: { padding: "x".repeat(66_000) } } });
  expect(oversized.status()).toBe(413);
  const wrongOrigin = await request.post("/api/mcp", { headers: { ...headers, origin: "https://example.invalid" }, data: { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} } });
  expect(wrongOrigin.status()).toBe(403);
});
