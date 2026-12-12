"use client";

import { useViewport } from "@/components/pagination";
import { ChevronDownIcon } from "@/components/icons";
import { useSyncExternalStore, type ReactNode } from "react";

const sections = [
  { id: "connect", label: "Connect" },
  { id: "tools", label: "Tools" },
  { id: "example", label: "Example" },
  { id: "resources", label: "Resources" },
  { id: "limits", label: "Limits" },
];

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

export function DocsNav() {
  const current = useSyncExternalStore(subscribe,
    () => sections.find(section => section.id === location.hash.slice(1))?.id ?? "connect",
    () => "connect");
  return (
    <nav className="docs-nav" aria-label="Developer guide">
      <p>Developer guide</p>
      {sections.map(({ id, label }) => (
        <a key={id} href={`#${id}`} aria-current={current === id ? "location" : undefined}>
          {id === "limits" ? <>{label}<span>&nbsp;&amp; privacy</span></> : label}
        </a>
      ))}
    </nav>
  );
}

export function Topics({ entries }: { entries: [string, ReactNode][] }) {
  const { width, height } = useViewport();
  const compact = width <= 640 || height < 700 || (width <= 850 && height <= 760);
  const content = entries.map(([name, description]) => {
    const label = !name.includes(" ") ? <code>{name}</code> : name;
    if (compact) return (
      <details key={name} name="topic">
        <summary>{label}<ChevronDownIcon/></summary>
        <p>{description}</p>
      </details>
    );
    return <div key={name}><dt>{label}</dt><dd>{description}</dd></div>;
  });
  return compact ? <div className="docs-topics not-prose">{content}</div>
    : <dl className="docs-reference not-prose">{content}</dl>;
}
