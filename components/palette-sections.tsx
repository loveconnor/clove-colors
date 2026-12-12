"use client";

import { useState } from "react";
import { Button } from "./ui/button";

export function PaletteSections() {
  const [active, setActive] = useState("Colors");
  return (
    <div className="palette-sections" data-section={active} role="group" aria-label="Palette sections">
      {["Colors", "Preview", "Details"].map(section =>
        <Button key={section} variant="ghost" aria-pressed={active === section}
          onClick={() => setActive(section)}>{section}</Button>
      )}
    </div>
  );
}
