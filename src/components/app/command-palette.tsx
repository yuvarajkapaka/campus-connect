"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CornerDownLeft,
  Newspaper,
  PackageSearch,
  Pin,
  Search,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { search } from "@/lib/actions";
import type { SearchHit } from "@/lib/types";
import { Kbd } from "@/components/ui/kbd";
import { Modal } from "@/components/ui/modal";
import { allItems } from "./nav";
import { useStore } from "./store";

type Row = { id: string; icon: LucideIcon; title: string; meta: string; run: () => void };

const kindIcon: Record<SearchHit["kind"], LucideIcon> = {
  event: CalendarDays,
  post: Newspaper,
  team: Users,
  item: PackageSearch,
};

/**
 * ⌘K. Searches notices, events, team requests and lost items.
 * Opened from the keyboard it appears instantly; moving through results never animates.
 */
export function CommandPalette() {
  const { user, paletteOpen, paletteInstant, closePalette, setComposerOpen } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setHits([]);
      setIndex(0);
    }
  }, [paletteOpen]);

  // Debounced server search. A stale response never overwrites a newer one.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }
    let stale = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const found = await search(q);
        if (!stale) setHits(found);
      } finally {
        if (!stale) setSearching(false);
      }
    }, 140);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: Row[] = [
      { id: "new", icon: Pin, title: "Pin a notice", meta: "Action", run: () => setComposerOpen(true) },
      ...allItems(user.role).map((n) => ({
        id: n.href,
        icon: n.icon,
        title: `Go to ${n.label}`,
        meta: "Page",
        run: () => router.push(n.href),
      })),
    ];
    if (!q) return pages;
    return [
      ...pages.filter((p) => p.title.toLowerCase().includes(q)),
      ...hits.map((h) => ({
        id: `${h.kind}-${h.id}`,
        icon: kindIcon[h.kind],
        title: h.title,
        meta: h.meta,
        run: () => router.push(h.href),
      })),
    ];
  }, [query, hits, router, setComposerOpen, user.role]);

  const current = Math.min(index, Math.max(rows.length - 1, 0));

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current]);

  function choose(row: Row | undefined) {
    if (!row) return;
    closePalette();
    row.run();
  }

  return (
    <Modal
      open={paletteOpen}
      onClose={closePalette}
      label="Search campus"
      instant={paletteInstant}
      className="max-w-[560px] overflow-hidden"
    >
      <div className="flex items-center gap-2.5 border-b border-line px-3">
        <Search size={16} aria-hidden className="text-muted" />
        <input
          data-autofocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-results"
          aria-activedescendant={rows[current] ? `palette-${rows[current].id}` : undefined}
          aria-label="Search notices, events, teams and lost items"
          placeholder="Search notices, events, teams, lost things"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndex((current + 1) % Math.max(rows.length, 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((current - 1 + rows.length) % Math.max(rows.length, 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(rows[current]);
            }
          }}
          className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-muted/80 focus:outline-none"
        />
        <Kbd>Esc</Kbd>
      </div>

      {rows.length > 0 ? (
        <ul
          ref={list}
          id="palette-results"
          role="listbox"
          aria-label="Results"
          className="max-h-[320px] overflow-y-auto p-1"
        >
          {rows.map((r, i) => {
            const on = i === current;
            return (
              <li
                key={r.id}
                id={`palette-${r.id}`}
                role="option"
                aria-selected={on}
                onPointerMove={() => setIndex(i)}
                onClick={() => choose(r)}
                className={cn(
                  "flex h-9 cursor-default items-center gap-2.5 rounded-btn px-2 text-sm",
                  on && "bg-sunken",
                )}
              >
                <r.icon size={16} aria-hidden className="text-muted" />
                <span className="min-w-0 flex-1 truncate">{r.title}</span>
                <span className="meta hidden shrink-0 text-muted sm:inline">{r.meta}</span>
                {on ? <CornerDownLeft size={14} aria-hidden className="text-muted" /> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-muted" aria-live="polite">
          {searching
            ? "Checking the board…"
            : `Nothing on the board matches “${query.trim()}”. Not even in Lost & Found.`}
        </p>
      )}
    </Modal>
  );
}
