import Link from "next/link";
import { PalettePreviewToggle } from "./palette-preview-toggle";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand-mark" href="/" aria-label="Clove Colors, generator">
        <span className="brand-glyph" aria-hidden="true"><i/><i/><i/><i/></span>
        <span>Clove Colors</span>
      </Link>
      <nav aria-label="Primary navigation">
        <Link href="/">Create</Link>
        <Link href="/explore">Explore</Link>
        <Link href="/visualize">Visualize</Link>
        <Link href="/docs/mcp">MCP</Link>
      </nav>
      <div className="site-header__preview">
        <PalettePreviewToggle />
      </div>
    </header>
  );
}
