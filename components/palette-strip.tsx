export function PaletteStrip({ colors }: { colors: string[] }) {
  return (
    <span className="palette-strip" role="img" aria-label={`Palette: ${colors.join(", ")}`}>
      {colors.map((color, index) => <i key={index} style={{ background: color }} />)}
    </span>
  );
}
