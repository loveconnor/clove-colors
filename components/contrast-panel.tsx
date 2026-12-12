import type { ContrastResult } from "@/lib/color/types";
import { AlertIcon, CheckIcon, MoonIcon, SunIcon } from "./icons";
import { Badge } from "./ui/badge";

type ModeProps = { mode: "light" | "dark"; results: ContrastResult[] };

export function ModeSummary({ mode, results }: ModeProps) {
  const light = mode === "light";
  const passed = results.filter(result => result.passes).length;
  return (
    <div className="mode-summary">
      {light ? <SunIcon/> : <MoonIcon/>}
      {light ? "Light mode" : "Dark mode"}
      <span>{passed} of {results.length} passed</span>
    </div>
  );
}

export function ContrastPanel({ mode, results, start, end }: ModeProps & { start: number; end: number }) {
  const ordered = [...results].sort((a, b) => Number(a.passes) - Number(b.passes));
  return (
    <section className="contrast-panel" aria-label={mode + " mode"}>
      <ModeSummary mode={mode} results={results}/>
      {ordered.slice(start, end).map(result => (
        <div className="contrast-row" key={result.id}>
          <span className="contrast-sample" aria-hidden="true"
            style={{ color: result.foreground, background: result.background }}>
            {result.threshold === 3 ? <i/> : "Aa"}
          </span>
          <span><strong>{result.foregroundRole}</strong><small>on {result.backgroundRole}</small></span>
          <div className="contrast-score">
            <Badge variant={result.passes ? "success" : "destructive"}>
              {result.passes ? <CheckIcon/> : <AlertIcon/>}
              <span className="sr-only">{result.passes ? "Pass" : "Fail"}, ratio </span>
              {result.ratio}:1
            </Badge>
            <small>Min {result.threshold}:1</small>
          </div>
        </div>
      ))}
    </section>
  );
}
