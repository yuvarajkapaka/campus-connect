"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/cn";
import { ease, enter, fall, pinDrop, spring, springFast, stagger } from "@/lib/motion";

/**
 * Small pieces of motion shared across pages. Each one handles reduced motion itself
 * where <MotionConfig reducedMotion="user"> does not reach (motion values, clip-path, pathLength).
 */

// ── Hydration guard ────────────────────────────────────────────────────────────
// Text that counts up must not flash "final → 0 → final" on a hard load, where the
// server HTML is already on screen. So counting only happens on client navigations.
let hydrated = false;
function useMountedAfterHydration() {
  const [animateIt] = useState(() => typeof window !== "undefined" && hydrated);
  useEffect(() => {
    hydrated = true;
  }, []);
  return animateIt;
}

// ── Things on the board ───────────────────────────────────────────────────────

/**
 * A list item that knows how to arrive and leave.
 *
 * - Arrives when it is scrolled into view, not before, so nothing plays off-screen. The first
 *   screenful comes in one after another; anything scrolled to later appears without a wait.
 * - Something just posted drops on like a pinned note.
 * - Filtered out, it fades. Taken down, it falls off the board. To tell the two apart, give the
 *   surrounding AnimatePresence `custom={ids of everything that still exists}`.
 *
 * Children can join in by using the same variant names, "hidden" and "shown" (see PinHead).
 */
export function Pinned({
  id,
  index,
  fresh,
  ...props
}: {
  id: string;
  index: number;
  fresh?: boolean;
} & Omit<React.ComponentProps<typeof motion.li>, "id"> & { domId?: string }) {
  const { domId, ...rest } = props;
  const [born] = useState(() => (typeof performance === "undefined" ? 0 : performance.now()));
  return (
    <motion.li
      id={domId}
      layout="position"
      variants={{
        hidden: fresh ? pinDrop.initial : enter.initial,
        shown: () => ({
          ...(fresh ? pinDrop.animate : enter.animate),
          transition: fresh
            ? pinDrop.transition
            : { ...spring, delay: performance.now() - born < 400 ? stagger(index) : 0 },
        }),
        gone: (existing?: Set<string>) =>
          existing && !existing.has(id) ? fall(index % 2 ? 1 : -1) : enter.exit,
      }}
      initial="hidden"
      whileInView="shown"
      exit="gone"
      viewport={{ once: true, amount: 0.05 }}
      transition={{ layout: spring }}
      {...rest}
    />
  );
}

/** The pin goes in just after its slip lands. Follows a surrounding Pinned; still everywhere else. */
export function PinHead({ className }: { className?: string }) {
  return (
    <motion.span
      aria-hidden
      variants={{
        hidden: { opacity: 0, y: -9, scale: 1.3 },
        shown: { opacity: 1, y: 0, scale: 1, transition: { ...springFast, delay: 0.2 } },
      }}
      className={cn("pin-head", className)}
    />
  );
}

/** Instant-film haze over a picture that clears as the polaroid develops. */
export function Developing() {
  return (
    <motion.span
      aria-hidden
      variants={{
        hidden: { opacity: 1 },
        shown: { opacity: 0, transition: { duration: 1.3, delay: 0.25, ease: [0.4, 0, 0.3, 1] } },
      }}
      className="pointer-events-none absolute inset-0 bg-sunken opacity-0"
    />
  );
}

/** Uncovers its content left to right, like boxes being ticked along a row. */
export function Wipe({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
      animate={{ clipPath: "inset(0 0% 0 0)" }}
      transition={{ duration: 0.6, delay, ease: [0.65, 0, 0.35, 1] }}
    >
      {children}
    </motion.div>
  );
}

// ── Numbers that roll ─────────────────────────────────────────────────────────

/** A count that changes while you watch rolls over like a date stamp: up for more, down for fewer. */
export function Roll({ value, className }: { value: number; className?: string }) {
  const [[last, way], setLast] = useState<[number, 1 | -1]>([value, 1]);
  if (value !== last) setLast([value, value > last ? 1 : -1]);
  return (
    <span className={cn("relative inline-flex overflow-hidden tabular-nums", className)}>
      <AnimatePresence mode="popLayout" initial={false} custom={way}>
        <motion.span
          key={value}
          custom={way}
          variants={{
            from: (w: number) => ({ y: `${w * 100}%`, opacity: 0 }),
            here: { y: "0%", opacity: 1 },
            to: (w: number) => ({ y: `${w * -100}%`, opacity: 0 }),
          }}
          initial="from"
          animate="here"
          exit="to"
          transition={springFast}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

// ── Paper that responds to the cursor ─────────────────────────────────────────

/**
 * Wraps a piece of paper (polaroid, sticky note). Under a mouse it tips a few degrees
 * towards the pointer and lifts off the board; the shadow underneath grows as it lifts.
 * Touch and pen get nothing: there is no hover to respond to.
 */
export function PaperTilt({
  children,
  max = 4,
  className,
}: {
  children: React.ReactNode;
  /** Largest tip in degrees. Keep it small: this is paper, not a playing card. */
  max?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const lift = useMotionValue(0);
  const cfg = { stiffness: 220, damping: 24, mass: 0.6 };
  const rotateX = useSpring(rx, cfg);
  const rotateY = useSpring(ry, cfg);
  const y = useSpring(lift, cfg);
  const shadow = useTransform(y, [0, -4], [0, 1]);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * max * 2);
    rx.set(-py * max * 2);
    lift.set(-4);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
    lift.set(0);
  }

  return (
    <motion.div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX, rotateY, y, transformPerspective: 900 }}
      className={cn("relative", className)}
    >
      {/* Contact shadow. Only its opacity animates, so it costs nothing to paint. */}
      <motion.span
        aria-hidden
        style={{ opacity: shadow }}
        className="pointer-events-none absolute inset-x-5 bottom-0 top-8 -z-10 translate-y-1 rounded-[4px] bg-ink/12 blur-md"
      />
      {children}
    </motion.div>
  );
}

// ── Numbers that count up ─────────────────────────────────────────────────────

/** A figure that counts up from zero when a page is opened. Exact on a hard load. */
export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  delay = 0,
  format,
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  /** Custom formatting, e.g. rupees. Overrides decimals and suffix. */
  format?: (n: number) => string;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const fromZero = useMountedAfterHydration() && !reduce;
  const mv = useMotionValue(fromZero ? 0 : value);
  const show = (v: number) => (format ? format(Math.round(v)) : v.toFixed(decimals) + suffix);
  const text = useTransform(mv, show);
  const first = useRef(true);

  useEffect(() => {
    // First run counts from zero (or not at all); later value changes glide from the old value.
    if (first.current && !fromZero) {
      first.current = false;
      mv.set(value);
      return;
    }
    first.current = false;
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [value, delay, fromZero, reduce, mv]);

  return (
    <span className={cn("tabular-nums", className)}>
      {/* Screen readers get the real number, not every frame of the count. */}
      <span className="sr-only">{show(value)}</span>
      <motion.span aria-hidden>{text}</motion.span>
    </span>
  );
}

// ── Meter fill ────────────────────────────────────────────────────────────────

/**
 * The coloured part of a meter, drawn left to right with clip-path so the rounded
 * ends never squash (scaleX would turn them into ellipses).
 */
export function MeterFill({ value, color, delay = 0.12 }: { value: number; color: string; delay?: number }) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(100, value));
  const shown = `inset(0 ${100 - v}% 0 0 round 9999px)`;
  return (
    <motion.span
      aria-hidden
      className="absolute inset-0 rounded-full"
      style={{ background: color }}
      initial={reduce ? false : { clipPath: "inset(0 100% 0 0 round 9999px)" }}
      animate={{ clipPath: shown }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    />
  );
}

// ── Rubber stamp ──────────────────────────────────────────────────────────────

/**
 * Stamped on a ticket's stub when you RSVP. It comes down from above,
 * lands slightly over-pressed and settles, the way a hand stamp does.
 * Lifting it (cancelling) is quick and quiet.
 */
export function Stamp({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show ? (
        <motion.span
          key="stamp"
          aria-hidden
          initial={{ opacity: 0, scale: 1.7, rotate: -4 }}
          animate={{
            opacity: [0, 1, 0.95],
            scale: [1.7, 0.94, 1],
            rotate: [-4, -10, -9],
            transition: { duration: 0.42, times: [0, 0.62, 1], ease: [0.3, 0, 0.2, 1] },
          }}
          exit={{ opacity: 0, scale: 1.06, transition: { duration: 0.14, ease } }}
          className={cn(
            "pointer-events-none absolute -bottom-1.5 left-1/2 z-10 -translate-x-1/2 select-none whitespace-nowrap",
            "rounded-[3px] border-[1.5px] border-accent-text px-1 py-px outline outline-1 outline-offset-[1.5px] outline-accent-text/60",
            "font-mono text-[10px] font-bold uppercase leading-[13px] tracking-[0.14em] text-accent-text",
            "mix-blend-multiply dark:mix-blend-screen",
          )}
        >
          {children}
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

// ── Receipt printing out ──────────────────────────────────────────────────────

/** A receipt feeding out of the printer: revealed top-down while sliding down into place. */
export function PrintReveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { clipPath: "inset(0 0 100% 0)", y: -24 }}
      animate={{ clipPath: "inset(0 0 0% 0)", y: 0 }}
      transition={{ duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
    >
      {children}
    </motion.div>
  );
}

// ── Tick that draws itself ────────────────────────────────────────────────────

/** Circle, then tick, drawn as if with a pen. For the one moment a payment goes through. */
export function DrawnCheck({ size = 40, className }: { size?: number; className?: string }) {
  const reduce = useReducedMotion();
  const from = reduce ? false : { pathLength: 0, opacity: 0 };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <motion.circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        initial={from}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.65, 0, 0.35, 1] }}
        style={{ rotate: -90, originX: "50%", originY: "50%" }}
      />
      <motion.path
        d="m8 12.4 2.7 2.6L16 9.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={from}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.28, delay: reduce ? 0 : 0.42, ease: [0.3, 0, 0.2, 1] }}
      />
    </svg>
  );
}

// ── Page entrance ─────────────────────────────────────────────────────────────

/** Used by the (app) template: each page settles in under the nav, which stays put. */
export function PageEnter({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, duration: 0.32 }}
    >
      {children}
    </motion.div>
  );
}

// ── Dial ──────────────────────────────────────────────────────────────────────

/**
 * Half-dial for a single percentage against a line you must stay above (75% attendance).
 * The arc is drawn on with pathLength, then the needle-less reading counts up in the middle.
 */
export function Dial({
  value,
  min = 75,
  color,
  children,
}: {
  value: number;
  min?: number;
  color: string;
  /** The reading, rendered in the hollow of the dial. */
  children?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const v = Math.max(0, Math.min(100, value)) / 100;
  const arc = "M 14 100 A 86 86 0 0 1 186 100";
  // The minimum line, as a short tick across the track.
  const a = Math.PI * (1 - min / 100);
  const tick = (r: number) => `${100 + r * Math.cos(a)} ${100 - r * Math.sin(a)}`;
  return (
    <div className="relative mx-auto w-full max-w-[260px]">
      <svg viewBox="0 0 200 108" className="block w-full overflow-visible" aria-hidden>
        <path d={arc} fill="none" strokeWidth="13" strokeLinecap="round" style={{ stroke: `color-mix(in srgb, ${color} 18%, var(--surface))` }} />
        <motion.path
          d={arc}
          fill="none"
          strokeWidth="13"
          strokeLinecap="round"
          style={{ stroke: color }}
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: v }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        />
        <path d={`M ${tick(72)} L ${tick(100)}`} strokeWidth="1.5" style={{ stroke: "var(--ink)" }} opacity={0.6} />
        <text
          x={100 + 108 * Math.cos(a)}
          y={100 - 108 * Math.sin(a)}
          textAnchor="start"
          className="fill-muted font-mono text-[8px]"
        >
          {min}%
        </text>
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">{children}</div>
    </div>
  );
}
