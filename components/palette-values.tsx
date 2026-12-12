"use client";

import { useColorCopy } from "./use-color-copy";
import { swatchLabelColor } from "@/lib/color/theme-preview";
import { parseColor } from "@/lib/color/engine";
import { CheckIcon, CopyIcon } from "./icons";
import { Button } from "./ui/button";

export function PaletteValues({ colors }: { colors: string[] }) {
  const { copied, error, copy } = useColorCopy();
  return (
    <section className="palette-values" aria-label="Copy palette colors">
      {colors.map(color => {
        const { r, g, b } = parseColor(color).rgb;
        return (
          <Button
            key={color}
            aria-label={`Copy ${color}`}
            style={{ background: color, color: swatchLabelColor(color) }}
            onClick={() => copy(color)}
          >
            <span>{color}<small>RGB {r} {g} {b}</small></span>
            {copied === color ? <CheckIcon/> : <CopyIcon/>}
          </Button>
        );
      })}
      <p role="status" className={error ? "" : "sr-only"}>
        {error ? "Allow clipboard access to copy a color." : copied && `${copied} copied.`}
      </p>
    </section>
  );
}
