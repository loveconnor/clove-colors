import { ImageResponse } from "next/og";
import { DEFAULT_PALETTE_RECIPE } from "@/lib/color/defaults";
import { bestTextColor } from "@/lib/color/engine";

export const alt = "Clove Colors — Color palette generator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: 54, background: "#fbfbfa", color: "#191a1b" }}>
      <strong style={{ fontSize: 32, letterSpacing: -1 }}>Clove Colors</strong>
      <span style={{ margin: "30px 0 45px", fontSize: 90, letterSpacing: -5 }}>Palette generator</span>
      <div style={{ display: "flex", flex: 1, gap: 12 }}>
        {DEFAULT_PALETTE_RECIPE.colors.map(color => (
          <div key={color} style={{ flex: 1, display: "flex", alignItems: "flex-end", padding: 20, background: color, borderRadius: 18, color: bestTextColor(color), fontSize: 28 }}>{color}</div>
        ))}
      </div>
    </div>, size,
  );
}
