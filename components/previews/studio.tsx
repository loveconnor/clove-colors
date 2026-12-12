import { projects, StudioMark, StudioPhoto } from "./studio-art";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Grid2x2, Plus, X } from "honestui/icons";
import { Button } from "../ui/button";

export function Studio({ start }: { start: number }) {
  const [index, setIndex] = useState(start);
  const [view, setView] = useState<"project" | "index" | "info">("project");
  const firstProject = useRef<HTMLButtonElement>(null);
  const project = projects[index];
  const step = (delta: number) => setIndex(current => (current + delta + projects.length) % projects.length);
  const focusGallery = () => requestAnimationFrame(() => document.getElementById("studio-gallery")?.focus({ preventScroll: true }));

  return (
    <section className="studio" aria-label="Offset studio portfolio" onKeyDown={event => {
      if (view !== "project" && event.key === "Escape") {
        setView("project");
        focusGallery();
      }
    }}>
      <header>
        <h1>Offset<StudioMark/></h1>
        <p>Independent studio for<br/>design &amp; art direction.</p>
        <nav aria-label="Studio">
          <Button variant="ghost" aria-pressed={view === "index"} onClick={() => setView(view === "index" ? "project" : "index")}>
            <Grid2x2 aria-hidden="true"/>Index
          </Button>
          <Button variant="outline" aria-pressed={view === "info"} onClick={() => setView(view === "info" ? "project" : "info")}>
            Studio {view === "info" ? <X aria-hidden="true"/> : <Plus aria-hidden="true"/>}
          </Button>
        </nav>
      </header>
      {view === "project" && (
        <div id="studio-gallery" tabIndex={-1}>
          <StudioPhoto index={index}/>
          <div className="studio-caption">
            <div aria-live="polite" aria-atomic="true">
              <span className="studio-count">0{index + 1} / 0{projects.length}</span>
              <h2>{project.name}</h2>
              <span>{project.field}, {project.year}</span>
            </div>
            <div>
              <Button variant="outline" size="icon-lg" aria-label="Previous project" onClick={() => step(-1)}><ArrowLeft aria-hidden="true"/></Button>
              <Button variant="outline" size="icon-lg" aria-label="Next project" onClick={() => step(1)}><ArrowRight aria-hidden="true"/></Button>
            </div>
          </div>
        </div>
      )}
      {view === "index" && (
        <div className="studio-index">
          {projects.map((item, i) => (
            <button ref={i === 0 ? firstProject : undefined} key={item.file} type="button" onClick={() => { setIndex(i); setView("project"); focusGallery(); }}>
              <StudioPhoto index={i} thumbnail/>
              <span>0{i+1}</span>{item.name}<ArrowRight aria-hidden="true"/>
            </button>
          ))}
        </div>
      )}
      {view === "info" && (
        <div className="studio-info">
          <h2>Offset is an independent design studio working across sport, architecture and the arts.</h2>
          <div>
            <p>We make campaigns, direct photo shoots and design printed editions. Our work begins with a single image and the story it can tell.</p>
            <Button onClick={() => {
              setView("index");
              requestAnimationFrame(() => firstProject.current?.focus());
            }}>View projects <ArrowRight aria-hidden="true"/></Button>
          </div>
        </div>
      )}
    </section>
  );
}
