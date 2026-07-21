import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() { return <main id="main-content" className="page-shell"><header className="page-intro"><div><p className="eyebrow">404 · Not found</p><h1>That color is off the map.</h1></div><div><p>The page or palette may have moved, or the address may be incomplete.</p><p><Button asChild><Link href="/explore">Explore palettes</Link></Button></p></div></header></main>; }
