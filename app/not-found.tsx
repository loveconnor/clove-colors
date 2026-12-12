import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main-content" className="page-shell not-found">
      <div className="not-found__body">
        <svg className="error-code" viewBox="0 0 182 70" aria-hidden="true">
          {["1..2.333.4..1", "1..2.3.3.4..1", "1222.3.3.4411", "...2.3.3....1", "...2.333....1"].map((row, y) =>
            Array.from(row, (value, x) => (
              <rect key={y * 13 + x} x={x * 14 + 1} y={y * 14 + 1} width="12" height="12" rx="3"
                fill={value === "." ? "var(--hui-color-background-neutral-secondary)" : `var(--brand-${value})`} />
            ))
          )}
        </svg>
        <h1><span className="sr-only">404 </span>Page not found</h1>
        <p>The page or palette may have moved, or the address may be incomplete.</p>
        <div className="not-found__actions">
          <Button size="lg" render={<Link href="/" />}>Open the generator</Button>
          <Button size="lg" variant="outline" render={<Link href="/explore" />}>Explore palettes</Button>
        </div>
      </div>
    </main>
  );
}
