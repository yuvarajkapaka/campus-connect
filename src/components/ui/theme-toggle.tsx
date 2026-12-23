"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Flips data-theme on <html> and remembers the choice.
 * Both icons are rendered and CSS picks one, so there is nothing to hydrate.
 */
export function ThemeToggle() {
  function flip(e: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem("cc-theme", next);
      } catch {}
    };

    // The new theme spreads out from the switch, like a lamp going on or off.
    // Skipped for keyboard presses (detail 0), reduced motion, and browsers without view transitions.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still || e.detail === 0) {
      apply();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${radius}px`);
    document.startViewTransition(apply);
  }

  return (
    <button
      type="button"
      onClick={flip}
      className="meta inline-flex h-8 items-center gap-2 rounded-btn border border-line-strong bg-surface px-2.5 text-ink transition-colors duration-150 hover:bg-sunken"
    >
      <Sun size={14} aria-hidden className="hidden [[data-theme=dark]_&]:block" />
      <Moon size={14} aria-hidden className="[[data-theme=dark]_&]:hidden" />
      <span className="hidden [[data-theme=dark]_&]:inline">Lights on</span>
      <span className="[[data-theme=dark]_&]:hidden">Lights off</span>
    </button>
  );
}
