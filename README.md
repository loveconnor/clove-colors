# Clove Colors

Clove Colors is a free, accountless color workbench for designers and developers. It turns expressive palettes into sRGB-safe ramps, semantic light/dark themes, pair-level WCAG contrast reports, production exports, and read-only MCP output.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Useful checks:

```bash
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

The app has no database, authentication, cookies, billing, or behavioral analytics. The current working palette and explicitly saved palettes live only in the browser's local storage; Clove Colors never sends them to its server. Curated palettes are validated repository data in `lib/palettes.ts`; browser, export, curated, and MCP behavior share the pure TypeScript engine in `lib/color`.

## Routes

- `/` — palette generator and semantic system builder.
- `/explore` — 24 original curated palettes.
- `/palettes/[slug]` — static palette detail and provenance.
- `/visualize` — marketing, SaaS dashboard, and mobile settings previews.
- `/docs/mcp` — MCP client documentation.
- `/api/mcp` — stateless Streamable HTTP MCP endpoint.

MCP requests are limited to 64 KB and tool responses to 256 KB. Schemas also bound every collection and primitive, and browser-originated requests must match the deployed origin. Tools are read-only, make no external calls, and do not log palette payloads or full request bodies.

## Deployment

1. Set `NEXT_PUBLIC_SITE_URL` to the exact preview or production origin before building. It controls metadata, canonical, sitemap, and robots output.
2. Deploy a Vercel preview and verify the generator, static palette pages, `/api/mcp`, social cards, sitemap, CSP, and mobile performance.
3. In Vercel Firewall, add a rate-limit rule scoped to `Path equals /api/mcp`: **60 requests per minute per IP**, action **429 / deny**. The repository cannot create account-level WAF rules.
4. Promote only after the WAF rule and production metadata are verified. Rollback is a Vercel deployment revert; there is no data migration.

Clove Colors stores no palettes server-side. Vercel may still process ordinary request metadata such as IP address, timestamp, route, user agent, and response status as part of hosting and security operations.

## Release verification

Automated CI covers lint, TypeScript, unit/component contracts, production build, Chromium workflows, and axe. Before launch, manually verify keyboard-only use, VoiceOver with Safari, 200%/400% reflow, text spacing, reduced motion, forced colors, 320 px through wide layouts, MCP Inspector malformed/maximum-cardinality calls, preview status codes and canonicals, and Vercel WAF behavior. LCP ≤2.5 s and CLS ≤0.1 are launch targets; INP should be measured from real traffic after release.
