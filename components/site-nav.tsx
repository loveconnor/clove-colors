"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Generator", matches: (path: string) => path === "/" },
  { href: "/explore", label: "Explore", matches: (path: string) => path.startsWith("/explore") || path.startsWith("/palettes") },
  { href: "/visualize", label: "Visualize", matches: (path: string) => path.startsWith("/visualize") },
  { href: "/docs/mcp", label: "MCP docs", matches: (path: string) => path.startsWith("/docs") },
] as const;

export function SiteNav() {
  const pathname = usePathname() ?? "/";
  return (
    <nav className="site-nav" aria-label="Primary navigation">
      {links.map((link) => (
        <Link key={link.href} href={link.href} aria-current={link.matches(pathname) ? "page" : undefined}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
