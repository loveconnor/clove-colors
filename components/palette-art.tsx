import { memo, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, AudioLines, Play, Plus, SkipBack, SkipForward } from "honestui/icons";
import type { Palette } from "@/lib/color/types";
import { paletteTemplate } from "@/lib/palette-templates";
import { featuredTrack, previewPaint, studioProject, type thumbnailColors } from "./previews/paint";
import { RecordArt, Sleeve, tracks, trackTime } from "./previews/records";
import { projects, StudioMark, StudioPhoto } from "./previews/studio-art";
import { formatNumber, GaugeMark, report, Trend } from "./previews/traffic";
import "./previews/art.css";
import "./palette-art.css";

// Inert compositions share the portfolio prints, data series and album art
// without mounting dozens of interactive players, charts and popovers.
export const PaletteArt = memo(function PaletteArt({ palette, colors }: {
  palette: Palette;
  colors: ReturnType<typeof thumbnailColors>;
}) {
  const template = paletteTemplate(palette);
  const style = { ...previewPaint(palette.recipe.colors), ...colors } as CSSProperties;
  return (
    <div aria-hidden="true" className="palette-art" style={style}>
      <div className="palette-art__frame">
        {template === "website" && <Portfolio index={studioProject(palette)}/>}
        {template === "dashboard" && <Analytics/>}
        {template === "app" && <Player index={featuredTrack(palette)}/>}
      </div>
    </div>
  );
});

function Portfolio({ index }: { index: number }) {
  const project = projects[index];
  return (
    <div className="mini-studio">
      <div><strong>Offset<StudioMark/></strong>Index<span>Studio <Plus aria-hidden="true"/></span></div>
      <StudioPhoto index={index} thumbnail/>
      <div>0{index + 1} / 03 <b>{project.name}</b>{project.field}, {project.year}<ArrowLeft/><ArrowRight/></div>
    </div>
  );
}

const { series } = report(30);

function Analytics() {
  return (
    <div className="mini-gauge">
      <div><GaugeMark/><b>Gauge</b>Overview<span>Last 30 days</span></div>
      <div className="mini-metrics">
        {series.map(({ label, total }) => <div key={label}>{label}<b>{formatNumber(total)}</b></div>)}
      </div>
      <div className="mini-plot">
        <Trend {...series[0]}/>
        <i/><span>{formatNumber(series[0].values[22])}</span>
      </div>
      <div>Nov 1<span>Nov 8</span>Nov 16<span>Nov 23</span>Nov 30</div>
    </div>
  );
}

function Player({ index }: { index: number }) {
  return (
    <div className="mini-player">
      <div><AudioLines/>Side A</div>
      <div>
        <RecordArt index={index}/>
        <b>{tracks[index].title}</b>
        <div><SkipBack/><Play/><SkipForward/></div>
      </div>
      <div>
        <b>Track list</b>
        {tracks.slice(0, 4).map(({ title, seconds }, i) => (
          <div key={title} data-current={i === index}><Sleeve index={i} small/>{title}<span>{trackTime(seconds)}</span></div>
        ))}
      </div>
    </div>
  );
}
