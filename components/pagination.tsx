"use client";

import { useLayoutEffect, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "./icons";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function useViewport() {
  const [size, setSize] = useState({ width: 1280, height: 800 });
  useLayoutEffect(() => {
    const measure = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return size;
}

export function usePagination(count: number, size: number) {
  const [offset, setOffset] = useState(0);
  const pages = Math.ceil(count / size);
  const page = Math.max(0, Math.min(Math.floor(offset / size), pages - 1));
  const start = page * size;
  return { start, end: start + size, page, pages, onChange: (next: number) => setOffset(next * size), reveal: setOffset };
}

type PagerProps = Pick<ReturnType<typeof usePagination>, "page" | "pages" | "onChange"> & { label: string; jump?: boolean };

export function Pager({ label, page, pages, onChange, jump }: PagerProps) {
  if (pages < 2) return null;
  return (
    <nav className="pager" aria-label={label}>
      <Button variant="outline" size="icon" aria-label={`Previous ${label} page`} disabled={!page}
        onClick={() => onChange(page - 1)}><ArrowLeftIcon/></Button>
      {jump ? (
        <label>
          <Input key={page} size="sm" aria-label={`Go to ${label} page`} defaultValue={page + 1}
            inputMode="numeric" onFocus={event => event.currentTarget.select()}
            onKeyDown={event => {
              if (event.key === "Escape") event.currentTarget.value = String(page + 1);
              if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur();
            }}
            onBlur={event => {
              const value = Number(event.currentTarget.value);
              if (Number.isInteger(value) && value > 0 && value <= pages) onChange(value - 1);
              else event.currentTarget.value = String(page + 1);
            }}/>
          of {pages}
          <span className="sr-only" role="status">Page {page + 1} of {pages}</span>
        </label>
      ) : <span aria-live="polite" aria-atomic="true">{page + 1} of {pages}</span>}
      <Button variant="outline" size="icon" aria-label={`Next ${label} page`} disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}><ArrowRightIcon/></Button>
    </nav>
  );
}
