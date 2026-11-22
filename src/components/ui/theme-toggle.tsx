"use client";

import { Moon, Sun } from "lucide-react";

/**
 * Flips data-theme on <html> and remembers the choice.
 * Both icons are rendered and CSS picks one, so there is nothing to hydrate.
 */
export function ThemeToggle() {
  function flip() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("cc-theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Switch between light and dark theme"
      className="meta inline-flex h-8 items-center gap-2 rounded-btn border border-line-strong bg-surface px-2.5 text-ink transition-colors duration-150 hover:bg-sunken"
    >
      <Sun size={14} aria-hidden className="hidden [[data-theme=dark]_&]:block" />
      <Moon size={14} aria-hidden className="[[data-theme=dark]_&]:hidden" />
      <span className="hidden [[data-theme=dark]_&]:inline">Lights on</span>
      <span className="[[data-theme=dark]_&]:hidden">Lights off</span>
    </button>
  );
}
