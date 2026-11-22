"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { User } from "@/lib/types";

/* UI state shared across the shell. The data itself lives in the database. */

type Store = {
  user: User;

  /** id of the thing that was just posted, so it pin-drops instead of fading in */
  freshId: string | null;
  /** Generates an id for something about to be posted and marks it as fresh. */
  newFreshId: () => string;

  composerOpen: boolean;
  setComposerOpen: (open: boolean) => void;

  paletteOpen: boolean;
  /** true when the palette was opened from the keyboard: it then appears instantly */
  paletteInstant: boolean;
  openPalette: (via: "keyboard" | "pointer") => void;
  closePalette: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ user, children }: { user: User; children: React.ReactNode }) {
  const [freshId, setFreshId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [palette, setPalette] = useState({ open: false, instant: false });

  const newFreshId = useCallback(() => {
    const id = crypto.randomUUID();
    setFreshId(id);
    return id;
  }, []);

  const openPalette = useCallback(
    (via: "keyboard" | "pointer") => setPalette({ open: true, instant: via === "keyboard" }),
    [],
  );
  const closePalette = useCallback(() => setPalette((p) => ({ ...p, open: false })), []);

  const value = useMemo<Store>(
    () => ({
      user,
      freshId,
      newFreshId,
      composerOpen,
      setComposerOpen,
      paletteOpen: palette.open,
      paletteInstant: palette.instant,
      openPalette,
      closePalette,
    }),
    [user, freshId, newFreshId, composerOpen, palette, openPalette, closePalette],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const store = useContext(Ctx);
  if (!store) throw new Error("useStore must be used inside <StoreProvider>");
  return store;
}
