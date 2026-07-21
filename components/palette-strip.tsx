import { bestTextColor } from "@/lib/color/engine";

export function PaletteStrip({ colors, compact = false, labelled = true }: { colors: string[]; compact?: boolean; labelled?: boolean }) {
  return (
    <div className={`palette-strip${compact ? " palette-strip--compact" : ""}`} aria-label={`Palette: ${colors.join(", ")}`}>
      {colors.map((color, index) => (
        <div className="palette-strip__swatch" key={`${color}-${index}`} style={{ background: color, color: bestTextColor(color) }}>
          {labelled && <span>{color.toUpperCase()}</span>}
        </div>
      ))}
    </div>
  );
}
