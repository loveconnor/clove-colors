import Link from "next/link";
import { PalettePreviewToggle } from "./palette-preview-toggle";
import { SiteNav } from "./site-nav";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand-mark" href="/" aria-label="Clove Colors, generator">
        <span className="brand-glyph" aria-hidden="true"><i/><i/><i/><i/></span>
        <span>Clove Colors</span>
      </Link>
      <SiteNav />
      <div className="site-header__preview">
        <PalettePreviewToggle />
      </div>
    </header>
  );
}
