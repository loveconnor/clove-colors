import { Asterisk } from "honestui/icons";
import Image from "next/image";

export const projects = [
  { name: "In Motion", field: "Campaign", year: "2026", file: "motion", alt: "A sprinter in profile, hair streaking behind them" },
  { name: "Common Ground", field: "Art direction", year: "2025", file: "arc", alt: "A lone figure on the ramp of a concrete gallery" },
  { name: "After Bloom", field: "Print edition", year: "2024", file: "bloom", alt: "Backlit folds in the petals of a white poppy" },
];

export function StudioMark() {
  return <Asterisk aria-hidden="true" strokeWidth={4} strokeLinecap="square"/>;
}

export function StudioPhoto({ index, thumbnail = false }: { index: number; thumbnail?: boolean }) {
  const project = projects[index];
  return (
    <span className="studio-photo">
      <Image src={`/previews/${project.file}.webp`} alt={thumbnail ? "" : project.alt}
        fill unoptimized loading={thumbnail ? "lazy" : "eager"} />
    </span>
  );
}
