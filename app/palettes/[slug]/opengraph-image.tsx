import { ImageResponse } from "next/og";
import { getPalette } from "@/lib/palettes";

export const alt = "Clove Colors palette";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PaletteOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const palette = getPalette((await params).slug);
  const colors = palette?.recipe.colors ?? ["#171612", "#f4f1ea"];
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#f4f1ea", color: "#171612", fontFamily: "sans-serif" }}><div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "46px 54px" }}><strong style={{ fontSize: 28 }}>Clove Colors</strong><span style={{ fontSize: 20 }}>Original curated palette</span></div><div style={{ display: "flex", flex: 1 }}>{colors.map((color) => <div key={color} style={{ display: "flex", flex: 1, background: color }}/>)}</div><strong style={{ padding: "34px 54px", fontSize: 54, letterSpacing: -3 }}>{palette?.name ?? "Palette not found"}</strong></div>, size);
}
