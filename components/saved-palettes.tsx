"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PaletteRecipeV1, SavedPaletteV1 } from "@/lib/color/types";
import {
  createSavedPalette,
  MAX_SAVED_PALETTES,
  readSavedPalettes,
  renameSavedPalette,
  SAVED_PALETTES_STORAGE_KEY,
  writeSavedPalettes,
} from "@/lib/color/storage";
import { LibraryIcon, SaveIcon, TrashIcon } from "./icons";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Pager, usePagination, useViewport } from "./pagination";
import { PaletteStrip } from "./palette-strip";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";

const savedDateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

interface SavedPalettesProps {
  recipe: PaletteRecipeV1;
  onLoad: (palette: SavedPaletteV1) => void;
  onAnnounce: (message: string) => void;
  libraryPrefix?: ReactNode;
}

export function SavedPalettes({ recipe, onLoad, onAnnounce, libraryPrefix }: SavedPalettesProps) {
  const [palettes, setPalettes] = useState<SavedPaletteV1[]>([]);
  const { height } = useViewport();
  const pagination = usePagination(palettes.length, Math.max(1, Math.floor((height - 190) / 225)));
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setPalettes(readSavedPalettes(window.localStorage));
    });
    const syncSavedPalettes = (event: StorageEvent) => {
      if (event.key === SAVED_PALETTES_STORAGE_KEY) setPalettes(readSavedPalettes(window.localStorage));
    };
    window.addEventListener("storage", syncSavedPalettes);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", syncSavedPalettes);
    };
  }, []);

  const persist = (nextPalettes: SavedPaletteV1[], message: string) => {
    if (!writeSavedPalettes(window.localStorage, nextPalettes)) {
      setError("Couldn’t save changes. Check your browser’s storage settings and try again.");
      setIsOpen(true);
      return false;
    }
    setError("");
    setPalettes(nextPalettes);
    onAnnounce(message);
    return true;
  };

  const savePalette = () => {
    if (palettes.length >= MAX_SAVED_PALETTES) {
      onAnnounce(`You can save up to ${MAX_SAVED_PALETTES} palettes. Delete one before saving another.`);
      setIsOpen(true);
      return;
    }
    const palette = createSavedPalette(recipe, palettes, crypto.randomUUID(), new Date().toISOString());
    if (persist([palette, ...palettes], `${palette.name} saved in this browser.`)) setIsOpen(true);
  };

  const renamePalette = (palette: SavedPaletteV1, input: HTMLInputElement) => {
    const renamed = renameSavedPalette(palette, input.value, new Date().toISOString());
    if (!renamed) {
      input.value = palette.name;
      setError("Enter a name between 1 and 60 characters.");
      return;
    }
    if (renamed.name === palette.name) { setError(""); return; }
    const nextPalettes = palettes.map((item) => item.id === palette.id ? renamed : item);
    if (!persist(nextPalettes, `${palette.name} renamed to ${renamed.name}.`)) input.value = palette.name;
  };

  const deletePalette = (palette: SavedPaletteV1) => {
    persist(palettes.filter((item) => item.id !== palette.id), `${palette.name} deleted.`);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <div className="saved-palette-buttons">
        {libraryPrefix}
        <SheetTrigger render={<Button className="saved-palettes-trigger" variant="ghost" aria-label={`Open ${palettes.length} saved palette${palettes.length === 1 ? "" : "s"}`} />}>
          <LibraryIcon />Saved <span className="saved-count">{palettes.length}</span>
        </SheetTrigger>
        <Button className="save-palette-button" variant="outline" onClick={savePalette} disabled={palettes.length >= MAX_SAVED_PALETTES}>
          <SaveIcon />Save
        </Button>
      </div>
      <SheetContent className="saved-palettes-sheet" initialFocus={titleRef}>
        <SheetHeader>
          <SheetTitle ref={titleRef} tabIndex={-1}>Saved palettes</SheetTitle>
          <SheetDescription>Palettes are saved in this browser.</SheetDescription>
        </SheetHeader>
        <div className="saved-palettes-list">
          {error && <p role="alert">{error}</p>}
          {!palettes.length && (
            <div className="saved-palettes-empty">
              <PaletteStrip colors={recipe.colors}/>
              <p>No saved palettes yet</p>
              <Button onClick={savePalette}><SaveIcon/>Save current palette</Button>
            </div>
          )}
          {palettes.slice(pagination.start, pagination.end).map((palette) => (
            <article className="saved-palette" key={palette.id}>
              <PaletteStrip colors={palette.recipe.colors}/>
              <div className="saved-palette-meta">
                <label htmlFor={`saved-name-${palette.id}`}>Palette name</label>
                <time dateTime={palette.updatedAt}>Saved {savedDateFormat.format(new Date(palette.updatedAt))}</time>
              </div>
              <Input
                id={`saved-name-${palette.id}`}
                key={palette.name}
                defaultValue={palette.name}
                maxLength={60}
                onBlur={(event) => renamePalette(palette, event.currentTarget)}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
              />
              <div className="saved-palette-row-actions">
                <Button variant="outline" onClick={() => { onLoad(palette); setIsOpen(false); }}>Load</Button>
                <AlertDialog>
                  <AlertDialogTrigger render={<Button variant="ghost" size="icon" aria-label={`Delete ${palette.name}`} />}><TrashIcon /></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete {palette.name}?</AlertDialogTitle><AlertDialogDescription>This removes the saved copy from this browser. Your current working palette will not change.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose><AlertDialogClose render={<Button variant="destructive" onClick={() => deletePalette(palette)} />}>Delete palette</AlertDialogClose></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </article>
          ))}
          <Pager label="saved palettes" {...pagination}/>
        </div>
      </SheetContent>
    </Sheet>
  );
}
