"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Result } from "@/lib/types";

/**
 * Two-step remove, in place: the first press asks, the second does it.
 * Lighter than a dialog, and it keeps the thing you are removing in view.
 */
export function TakeDown({
  what,
  onConfirm,
  label = "Take down",
  className,
}: {
  /** Read out by screen readers, e.g. "notice". */
  what: string;
  onConfirm: () => Promise<Result>;
  label?: string;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const yes = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  // The pressed button disappears, so hand focus to its replacement instead of losing it.
  useEffect(() => {
    if (asking) yes.current?.focus();
    else if (wasAsking.current) first.current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  const button = "meta inline-flex h-7 items-center gap-1.5 rounded-btn px-1.5 transition-colors duration-150";

  if (!asking) {
    return (
      <button
        ref={first}
        type="button"
        aria-label={`${label}: ${what}`}
        onClick={() => setAsking(true)}
        className={cn(button, "text-muted hover:bg-sunken hover:text-red-text", className)}
      >
        <Trash2 size={14} aria-hidden />
        {label}
      </button>
    );
  }
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setAsking(false);
      }}
    >
      <button
        ref={yes}
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await onConfirm();
            if (!result.ok) {
              setError(result.error);
              setAsking(false);
            }
          })
        }
        className={cn(button, "bg-red-wash text-red-text hover:underline")}
      >
        {pending ? "Removing" : "Yes, remove"}
      </button>
      <button type="button" disabled={pending} onClick={() => setAsking(false)} className={cn(button, "text-muted hover:bg-sunken")}>
        Keep
      </button>
      {error ? <span role="alert" className="text-xs text-red-text">{error}</span> : null}
    </span>
  );
}
