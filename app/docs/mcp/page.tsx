import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "MCP server documentation",
  description:
    "Connect coding agents to Clove Colors palette generation, theme building, contrast checking, curated search, and token exports.",
  alternates: { canonical: "/docs/mcp" },
};

const example = `{
  "mcpServers": {
    "clove-colors": {
      "url": "https://colors.connorlove.com/api/mcp"
    }
  }
}`;

const call = `generate_palette({
  "count": 5,
  "harmony": "analogous",
  "seed": 1847
})`;

const sections = [
  { href: "#connect", label: "Connect", number: "01" },
  { href: "#tools", label: "Tools", number: "02" },
  { href: "#resources", label: "Resources", number: "03" },
  { href: "#limits", label: "Limits & privacy", number: "04" },
] as const;

export default function McpDocsPage() {
  return (
    <main id="main-content" className="page-shell docs-shell">
      <nav className="docs-nav" aria-label="On this page">
        <p className="docs-nav__label">On this page</p>
        {sections.map((section) => (
          <Button key={section.href} asChild variant="ghost">
            <a href={section.href}>
              <span className="docs-nav__number" aria-hidden="true">
                {section.number}
              </span>
              <span>{section.label}</span>
            </a>
          </Button>
        ))}
      </nav>

      <article className="docs-body typeset typeset-docs">
        <header className="docs-hero">
         
          <h1>Color systems, callable.</h1>
          <p>
            The Clove Colors MCP server gives compatible agents the same
            deterministic engine as the browser. It is read-only, stateless,
            and requires no account.
          </p>
        </header>

        <section className="docs-section" id="connect">
          <h2>Connect</h2>
          <p>
            Point your MCP client at <code>/api/mcp</code>. Replace the domain
            below with the deployed Clove Colors origin.
          </p>
          <pre>
            <code>{example}</code>
          </pre>
          <p>
            Local development uses <code>http://localhost:3000/api/mcp</code>.
          </p>
        </section>

        <section className="docs-section" id="tools">
          <h2>Tools</h2>
          <ul>
            <li>
              <code>generate_palette</code> — deterministic colors from count,
              harmony, seed, and optional locks.
            </li>
            <li>
              <code>build_theme</code> — ramps, semantic roles, light/dark
              modes, and pair-level contrast results.
            </li>
            <li>
              <code>check_contrast</code> — WCAG 2.2 ratios for supplied
              foreground/background pairs.
            </li>
            <li>
              <code>search_palettes</code> — original curated palettes by text
              and measurable properties.
            </li>
            <li>
              <code>export_tokens</code> — CSS, Tailwind v4, DTCG 2025.10, or
              plain JSON.
            </li>
          </ul>
          <pre>
            <code>{call}</code>
          </pre>
          <p>
            Every result includes <code>schemaVersion: 1</code>, structured
            content, and a short text summary.
          </p>
        </section>

        <section className="docs-section" id="resources">
          <h2>Resources</h2>
          <ul>
            <li>
              <code>clove://palettes/{`{slug}`}</code> — one curated palette
              with provenance.
            </li>
            <li>
              <code>clove://docs/color-model</code> — the engine’s OKLCH,
              gamut, and contrast model.
            </li>
          </ul>
        </section>

        <section className="docs-section" id="limits">
          <h2>Limits &amp; privacy</h2>
          <p>
            Requests are capped at 64 KB and responses at 256 KB. Arrays,
            strings, numbers, and result counts are bounded. Tools make no
            external network calls and never write palettes to a database.
          </p>
          <p>
            Clove Colors does not log palette payloads or full MCP request
            bodies. The hosting provider may still process ordinary request
            metadata such as IP address, timestamp, path, and response status.
            Deployments should enforce 60 requests per minute per IP for{" "}
            <code>/api/mcp</code> and return <code>429</code> when exceeded.
          </p>
        </section>
      </article>
    </main>
  );
}
