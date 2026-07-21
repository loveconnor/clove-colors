"use client";

import { LibraryIcon, SaveIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { PaletteRecipeV1, SavedPaletteV1 } from "@/lib/color/types";
import {
  createSavedPalette,
  MAX_SAVED_PALETTES,
  readSavedPalettes,
  renameSavedPalette,
  SAVED_PALETTES_STORAGE_KEY,
  writeSavedPalettes,
} from "@/lib/color/storage";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "./ui/sheet";

interface SavedPalettesProps {
  recipe: PaletteRecipeV1;
  onLoad: (palette: SavedPaletteV1) => void;
  onAnnounce: (message: string) => void;
  libraryPrefix?: ReactNode;
}

export function SavedPalettes({ recipe, onLoad, onAnnounce, libraryPrefix }: SavedPalettesProps) {
  const [palettes, setPalettes] = useState<SavedPaletteV1[]>([]);
  const [isOpen, setIsOpen] = useState(false);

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
      onAnnounce("This browser could not save the palette. Check its storage settings and try again.");
      return false;
    }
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
      onAnnounce("Palette names must contain 1 to 60 characters.");
      return;
    }
    if (renamed.name === palette.name) return;
    const nextPalettes = palettes.map((item) => item.id === palette.id ? renamed : item);
    if (!persist(nextPalettes, `${palette.name} renamed to ${renamed.name}.`)) input.value = palette.name;
  };

  const deletePalette = (palette: SavedPaletteV1) => {
    persist(palettes.filter((item) => item.id !== palette.id), `${palette.name} deleted.`);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <div className="saved-palette-buttons">
        <Button className="save-palette-button" variant="outline" onClick={savePalette} disabled={palettes.length >= MAX_SAVED_PALETTES}>
          <SaveIcon data-icon="inline-start" />Save
        </Button>
        {libraryPrefix}
        <SheetTrigger asChild>
          <Button className="saved-palettes-trigger" variant="outline" aria-label={`Open ${palettes.length} saved palettes`}>
            <LibraryIcon data-icon="inline-start" />Saved {palettes.length}
          </Button>
        </SheetTrigger>
      </div>
      <SheetContent className="saved-palettes-sheet">
        <SheetHeader>
          <SheetTitle>Saved palettes</SheetTitle>
          <SheetDescription>Stored only in this browser. Load one, rename it, or remove it.</SheetDescription>
        </SheetHeader>
        <div className="saved-palettes-list">
          {!palettes.length && <div className="saved-palettes-empty"><p>No saved palettes yet.</p><span>Use Save to keep a snapshot separate from your current working palette.</span></div>}
          {palettes.map((palette) => (
            <article className="saved-palette" key={palette.id}>
              <div className="saved-palette-strip" aria-label={`${palette.name} colors`}>{palette.recipe.colors.map((color, index) => <span style={{ background: color }} key={`${palette.id}-${index}`} />)}</div>
              <label htmlFor={`saved-name-${palette.id}`}>Palette name</label>
              <Input
                id={`saved-name-${palette.id}`}
                defaultValue={palette.name}
                maxLength={60}
                onBlur={(event) => renamePalette(palette, event.currentTarget)}
                onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
              />
              <div className="saved-palette-row-actions">
                <Button variant="outline" onClick={() => { onLoad(palette); setIsOpen(false); }}>Load</Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Delete ${palette.name}`}><Trash2Icon /></Button></AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader><AlertDialogTitle>Delete {palette.name}?</AlertDialogTitle><AlertDialogDescription>This removes the saved copy from this browser. Your current working palette will not change.</AlertDialogDescription></AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => deletePalette(palette)}>Delete palette</AlertDialogAction></AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </article>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
