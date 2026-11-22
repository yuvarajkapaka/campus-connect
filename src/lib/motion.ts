/**
 * Motion tokens. Every animation in the app is built from these.
 *
 * Rules of the house:
 * - Entrances materialise: fade + 8px rise + a touch of blur.
 * - Exits are quieter and quicker than entrances.
 * - Springs never overshoot (bounce: 0). Nothing loops.
 * - Keyboard-triggered UI (the command palette, shortcuts) does not animate.
 * - Reduced motion is handled once, by <MotionConfig reducedMotion="user"> in the shell.
 */

export const ease = [0.2, 0, 0, 1] as const;

/** Default: panels, cards, list items. */
export const spring = { type: "spring", duration: 0.4, bounce: 0 } as const;
/** Small things: icons, chips, the nav marker. */
export const springFast = { type: "spring", duration: 0.28, bounce: 0 } as const;

export const enter = {
  initial: { opacity: 0, y: 8, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: 0.15, ease } },
} as const;

/** The one flourish: a freshly posted item lands on the board like a pinned note. */
export const pinDrop = {
  initial: { opacity: 0, y: -22, scale: 1.035, rotate: -1.4, filter: "blur(3px)" },
  animate: { opacity: 1, y: 0, scale: 1, rotate: 0, filter: "blur(0px)" },
  transition: { type: "spring", duration: 0.5, bounce: 0 },
} as const;

/** Swapping one icon/label for another in place (save → saved, copy → copied). */
export const swap = {
  initial: { opacity: 0, scale: 0.8, filter: "blur(3px)" },
  animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, scale: 0.8, filter: "blur(3px)" },
  transition: { duration: 0.15, ease },
} as const;

/** Delay for the nth item of a list on first paint. Capped so long lists do not crawl in. */
export const stagger = (i: number) => Math.min(i, 7) * 0.035;
