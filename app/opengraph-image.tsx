import { ImageResponse } from "next/og";

export const alt = "Clove Colors — palettes you can actually ship";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#f4f1ea", color: "#171612", fontFamily: "sans-serif" }}><div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28, fontWeight: 700 }}><div style={{ display: "flex", width: 42, height: 42, background: "#6d43e5" }}/>Clove Colors</div><div style={{ display: "flex", flexDirection: "column" }}><span style={{ fontSize: 22, letterSpacing: 4, textTransform: "uppercase" }}>Chromatic workbench</span><strong style={{ maxWidth: 980, marginTop: 18, fontSize: 82, lineHeight: .94, letterSpacing: -5 }}>Palettes you can actually ship.</strong></div><div style={{ display: "flex", height: 72 }}><i style={{ flex: 1, background: "#d94c45" }}/><i style={{ flex: 1, background: "#ecb33f" }}/><i style={{ flex: 1, background: "#57a16c" }}/><i style={{ flex: 1, background: "#458bbf" }}/><i style={{ flex: 1, background: "#6d43e5" }}/></div></div>, size);
}
