"use client";

import { Pager, usePagination, useViewport } from "./pagination";
import { Fragment, useMemo } from "react";
import "./snippet.css";

// Keep newlines in the selectable text and line numbers in CSS. Only highlight
// simple color values and keys, so all formats preserve the original file.
function highlight(line: string) {
  const parts = line.split(/("[^"]*"|--[\w-]+|oklch\([^)]+\)|#[\da-fA-F]{6}|\b\d+(?:\.\d+)?\b)/g);
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const key = part.startsWith("--") || parts[i + 1].startsWith(":");
    const kind = key ? "key" : /^\d/.test(part) ? "number" : "string";
    return <span key={i} className={`example-${kind}`}>{part}</span>;
  });
}

export function Snippet({ code, label }: { code: string; label?: string }) {
  const lines = code.split("\n");
  return (
    <pre aria-label={label}>
      <code>
        {lines.map((line, index) => (
          <Fragment key={index}>
            {index > 0 && "\n"}
            <span className="example-line" aria-hidden="true"/>
            {lines.length > 500 ? line : highlight(line)}
          </Fragment>
        ))}
      </code>
    </pre>
  );
}

// Keep the original text intact across page boundaries, including long SVG lines.
export function PagedSnippet({ code, excerpt = false }: { code: string; excerpt?: boolean }) {
  const { width, height } = useViewport();
  const mobile = width <= 740;
  const columns = Math.max(20, Math.floor((mobile ? width - 72 : Math.min(1344, width * .92) * .62 - 90) / 8));
  const controlsHeight = mobile ? (height <= 735 ? 488 : 540) : 485;
  const rows = excerpt ? (mobile ? 2 : 6) : Math.max(2, Math.floor((height - controlsHeight) / 22));
  const chunks = useMemo(() => {
    const pages: string[] = [];
    let text = "";
    let lines = 0;
    for (const line of code.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
      const count = Math.ceil(line.length / columns);
      if (lines && lines + count > rows) {
        pages.push(text);
        text = "";
        lines = 0;
      }
      text += line;
      lines += count;
      while (lines > rows) {
        pages.push(text.slice(0, rows * columns));
        text = text.slice(rows * columns);
        lines -= rows;
      }
    }
    return [...pages, text];
  }, [code, columns, rows]);
  const pagination = usePagination(chunks.length, 1);
  if (excerpt) return <Snippet code={chunks[0].trimEnd() + "…"} label="Export excerpt"/>;
  return (
    <>
      <pre aria-label="Export preview"><code>{chunks.map((chunk, index) =>
        <span hidden={pagination.page !== index} key={index}>{index === pagination.page ? highlight(chunk) : chunk}</span>
      )}</code></pre>
      <Pager label="export" jump {...pagination}/>
    </>
  );
}
