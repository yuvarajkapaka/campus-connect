"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { ease, spring } from "@/lib/motion";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// ── Where a dialog comes from ─────────────────────────────────────────────────
// The last real click. Browsers fire "click" for Enter and Space on a button too, with detail 0.
let lastClick = { x: 0, y: 0, at: -Infinity };
if (typeof window !== "undefined") {
  window.addEventListener(
    "click",
    (e) => {
      lastClick = { x: e.clientX, y: e.clientY, at: e.detail === 0 ? -Infinity : performance.now() };
    },
    true,
  );
}

/** Offset from the middle of the dialog to the click that opened it, or null if the keyboard did. */
function cameFrom() {
  if (performance.now() - lastClick.at > 600) return null;
  const pull = (d: number) => Math.max(-90, Math.min(90, d * 0.16));
  return { x: pull(lastClick.x - window.innerWidth / 2), y: pull(lastClick.y - window.innerHeight * 0.36) };
}

/**
 * Dialog shell: backdrop, focus trap, Esc to close, focus restored on exit.
 * It grows out of the button that was clicked. Opened from the keyboard, it is simply there;
 * `instant` forces that.
 *
 * Rendered into <body> through a portal: a dialog opened from inside a sticky
 * sidebar would otherwise be trapped in that sidebar's stacking context and
 * sit behind the page.
 */
export function Modal({
  open,
  onClose,
  label,
  instant,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  instant?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Callers pass a new onClose on every render. Reading it through a ref keeps the effect
  // below tied to opening and closing only; otherwise each keystroke in a form would
  // re-run it and send focus back to the first field.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const node = panel.current;
    const first =
      node?.querySelector<HTMLElement>("[data-autofocus]") ??
      node?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !node) return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && document.activeElement === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  const [entrance, setEntrance] = useState<{ open: boolean; from: { x: number; y: number } | null }>({ open: false, from: null });
  if (open !== entrance.open) setEntrance({ open, from: open ? cameFrom() : entrance.from });
  const from = instant ? null : entrance.from;

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            aria-hidden
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
            initial={from ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.12, ease } }}
            transition={{ duration: 0.18, ease }}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className={cn(
              "relative w-full max-w-[520px] rounded-card border border-line-strong bg-surface",
              className,
            )}
            initial={from ? { opacity: 0, x: from.x, y: from.y, scale: 0.92, filter: "blur(4px)" } : false}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.985, transition: { duration: 0.12, ease } }}
            transition={{ ...spring, duration: 0.42 }}
          >
            {children}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
