import { Fragment } from "react";
import type { Metadata } from "next";
import { BookOpen, KeyRound, ShieldCheck } from "honestui/icons";
import { ClientConfig, CodeExample } from "@/components/code-example";
import { DocsNav, Topics } from "./docs-nav";
import "./docs.css";

export const metadata: Metadata = {
  title: "MCP server documentation",
  description:
    "Connect coding agents to Clove Colors palette generation, theme building, contrast checking, curated search, and token exports.",
  alternates: { canonical: "/docs/mcp" },
};

const call = `generate_palette({
  "count": 5,
  "harmony": "analogous",
  "seed": 1847
})`;

const tools: [string, string][] = [
  ["generate_palette", "Generate 3–10 colors from a harmony and seed. Lock individual colors to keep them in place."],
  ["build_theme", "Build color scales and semantic roles for light and dark modes, with contrast results for each pair."],
  ["check_contrast", "Check WCAG 2.2 contrast ratios for foreground and background pairs."],
  ["search_palettes", "Find curated palettes by keyword, color family, temperature, chroma, luminance or use."],
  ["export_tokens", "Export CSS, Tailwind v4, DTCG 2025.10 or plain JSON."],
];

const resources: [string, string][] = [
  ["clove://palettes/{slug}", "Read a curated palette, its origin and suggested uses."],
  ["clove://docs/color-model", "See how Clove Colors handles OKLCH, sRGB gamut mapping and contrast."],
];

function ServerArt() {
  return (
    <svg className="server-art" viewBox="0 0 340 196" aria-hidden="true" focusable="false">
      <g fill="none" stroke="var(--line-strong)" strokeDasharray="4 4">
        <path d="M14 43l310 155M14 153L308 6M28 0l302 151M50 196L326 58" />
      </g>
      {["var(--brand-3)", "var(--brand-4)", "var(--brand-2)", "var(--brand-1)", "var(--paper-raised)"].map((fill, i) => (
        <g key={fill} transform={`translate(170 ${129 - i * 18})`} fill={fill}>
          <path d="M-96 0v8q0 5 8 9l72 36q16 8 32 0l72-36q8-4 8-9V0Z" />
          <path d="M-96 0v8q0 5 8 9l72 36q16 8 32 0l72-36q8-4 8-9V0Z" fill="var(--ink)" opacity=".12" />
          <path d="M-88-8l72-36q16-8 32 0l72 36q16 8 0 16L16 44q-16 8-32 0L-88 8q-16-8 0-16Z" stroke={i === 4 ? "var(--line-strong)" : "none"}/>
        </g>
      ))}
      <g transform="matrix(.9 .45 -.9 .45 170 57)">
        {[1, 2, 4, 3].map((n,i) => (
          <path key={n} transform={`rotate(${90*i})`} d="M-1 -1h-12a12 12 0 1 1 12-12Z" fill={`var(--brand-${n})`} />
        ))}
      </g>
    </svg>
  );
}

export default function McpDocsPage() {
  return (
    <main id="main-content" className="docs-shell">
      <header className="docs-hero">
        <div>
          <span className="docs-kicker"><BookOpen aria-hidden="true" />Developer guide</span>
          <h1>MCP server</h1>
          <p>Connect your coding agent to Clove Colors to generate palettes, check contrast and export design tokens.</p>
          <ul className="docs-meta">
            <li><ShieldCheck aria-hidden="true" />Read-only</li>
            <li><KeyRound aria-hidden="true" />No account required</li>
          </ul>
        </div>
        <ServerArt />
      </header>
      <DocsNav />
      <article className="docs-body honest-prose">
        <section className="docs-section" tabIndex={-1} id="connect">
          <h2>Connect</h2>
          <p>Choose where the server runs, then add the configuration to your MCP client.</p>
          <ClientConfig />
          <p className="docs-note">If you host Clove Colors yourself, replace the domain with your own.</p>
        </section>

        <section className="docs-section" tabIndex={-1} id="tools">
          <h2>Tools</h2>
          <Topics entries={tools} />
        </section>

        <section className="docs-section" tabIndex={-1} id="example">
          <h2>Example tool call</h2>
          <CodeExample label="generate_palette" code={call} />
          <p>Each tool returns a short text summary and structured data with <code>schemaVersion: 1</code>.</p>
        </section>

        <section className="docs-section" tabIndex={-1} id="resources">
          <h2>Resources</h2>
          <Topics entries={resources} />
        </section>

        <section className="docs-section" tabIndex={-1} id="limits">
          <h2>Limits &amp; privacy</h2>
          <Topics entries={[
            ["Request and response sizes", <Fragment key="0">Send up to 64 KB per request. Structured tool results can contain up to 256 KB.
            Each tool also limits array lengths, string lengths, numeric ranges and result counts.</Fragment>],
            ["Data handling", <Fragment key="1">Tools make no external network calls and never save palettes to a database.
            Clove Colors does not log palette data or full MCP request bodies.
            The hosting provider may process your IP address, the time of the request,
            the path and the response status.</Fragment>],
            ["Rate limits for self-hosting", <Fragment key="2">Set a limit of 60 requests per minute per IP address for <code>/api/mcp</code>.
            Return <code>429</code> when a client exceeds it.</Fragment>],
          ]}/>
        </section>
      </article>
    </main>
  );
}
