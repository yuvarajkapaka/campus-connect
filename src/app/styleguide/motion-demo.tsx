"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pin, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ease, pinDrop, spring } from "@/lib/motion";

const notices = [
  "Mess menu changed: rajma chawal moves to Thursday.",
  "Found a Casio fx-991ES in LH-3. Claim it before the mid-sems.",
  "Robotics Club needs two more hands for line-follower testing tonight.",
  "Library open till 2 am through end-sems. Bring your ID card.",
];



/** The only "big" motion in the app: a new post drops onto the board like a pinned note. */
export function PinDropDemo() {
  const [count, setCount] = useState(1);
  const reduce = useReducedMotion();
  const shown = notices.slice(0, count).reverse();

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        <Button variant="accent" onClick={() => setCount((c) => Math.min(c + 1, notices.length))} disabled={count >= notices.length}>
          <Pin size={14} aria-hidden />
          Pin a notice
        </Button>
        <Button variant="ghost" onClick={() => setCount(0)} disabled={count === 0}>
          <RotateCcw size={14} aria-hidden />
          Clear board
        </Button>
      </div>

      <ul className="flex min-h-[188px] flex-col gap-2" aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((text) => (
            <motion.li
              key={text}
              layout={reduce ? false : "position"}
              initial={reduce ? { opacity: 0 } : pinDrop.initial}
              animate={pinDrop.animate}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ ...pinDrop.transition, layout: spring }}
              className="flex items-start gap-2.5 rounded-card border border-line bg-surface px-3 py-2.5 text-sm"
            >
              <motion.span
                aria-hidden
                initial={reduce ? false : { y: -8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.15, delay: 0.08, ease }}
                className="mt-[3px] text-accent-text"
              >
                <Pin size={14} />
              </motion.span>
              {text}
            </motion.li>
          ))}
        </AnimatePresence>
        {count === 0 ? (
          <li className="meta py-6 text-center text-muted">Board cleared. Pin something.</li>
        ) : null}
      </ul>
    </div>
  );
}
