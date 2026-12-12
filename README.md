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

## UI components

Interface primitives in `components/ui` are copied source from [HonestUI](https://www.honestui.com) (`honestui@0.9.0`, repository commit `78d9614`), built on `@base-ui/react@1.6.0`. The `honestui` package also supplies the theme tokens (`honestui/theme.css`), docs prose styles (`honestui/prose.css`), and interface icons (`honestui/icons`, wrapped in `components/icons.tsx`).

Copied components: alert, alert-dialog, avatar, badge, button, checkbox, command, density, field, group, input, kbd, label, menu, navigation-menu, popover, select, separator, sheet, tabs, textarea, and tooltip. The popover also exposes the portal container and collision settings so menus can inherit preview colors and fit short screens. `app/globals.css` maps HonestUI's `--hui-*` roles onto Clove's `--paper`, `--ink`, `--line`, and `--signal` variables so the palette preview re-themes every component.

The three interactive examples in `components/previews` use HonestUI controls, icons and tokens. `lib/color/honest-theme.ts` maps the generated light and dark roles to the active preview. Explore and palette detail pages reuse the same visual assets and sample data without mounting the interactive controls. [Preview assets](components/previews/ASSETS.md) documents the sample projects, images, records and audio.

At the time of writing, `npx honestui add` cannot fetch core primitives such as `button` (the registry returns 404), so updates come from the official repository's `registry/default/ui`.

## Routes

- `/` — palette generator and semantic system builder.
- `/explore` — 24 original curated palettes.
- `/palettes/[slug]` — static palette detail and provenance.
- `/visualize` — Offset studio portfolio, Gauge analytics with CSV export, and Side A music player.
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
