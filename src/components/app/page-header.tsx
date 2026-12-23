"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { springFast } from "@/lib/motion";

/**
 * Top of every page, set like the masthead of a department notice:
 * mono kicker, a big serif title whose highlighter stroke is drawn on as the page opens,
 * an optional handwritten margin note, and a double rule underneath.
 *
 * Once the masthead scrolls away, a slim bar with the title (and the action) stays pinned
 * to the top of the column, so you never lose where you are on a long register.
 */
export function PageHeader({
  kicker,
  title,
  lede,
  note,
  action,
}: {
  kicker: string;
  title: React.ReactNode;
  lede?: string;
  /** A few handwritten words in the margin, e.g. "3 new since lunch". */
  note?: string;
  action?: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Mobile has its own 56px header pinned at the top.
    const top = window.matchMedia("(min-width: 768px)").matches ? 0 : 56;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < top), {
      rootMargin: `-${top}px 0px 0px 0px`,
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      {/* Zero-height sticky track: the compact bar rides along the top of the column. */}
      <div className="sticky top-14 z-20 h-0 md:top-0">
        <AnimatePresence>
          {stuck ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
              transition={springFast}
              className="absolute inset-x-0 top-0 -mx-4 flex h-12 items-center justify-between gap-4 border-b border-line bg-paper px-4 md:-mx-8 md:px-8"
            >
              <p className="truncate font-serif text-[20px] font-semibold leading-none">{title}</p>
              <span className="meta hidden shrink-0 text-muted sm:block">{kicker}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <header ref={ref} className="mast mb-6">
        <p className="meta text-muted">{kicker}</p>
        <div className="mt-1.5 flex items-end justify-between gap-4">
          <div className="relative min-w-0">
            <h1 className="font-serif text-[42px] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[56px]">
              {title}
            </h1>
            {note ? (
              <p
                aria-hidden
                className="margin-note absolute -right-2 top-0 hidden translate-x-full -rotate-[4deg] whitespace-nowrap font-hand text-[18px] leading-5 text-accent-text sm:block"
              >
                {note}
              </p>
            ) : null}
          </div>
          {action ? <div className="shrink-0 pb-2">{action}</div> : null}
        </div>
        {note ? <p className="sr-only">{note}</p> : null}
        {lede ? <p className="mt-2 max-w-[56ch] text-sm leading-[22px] text-muted">{lede}</p> : null}
      </header>
    </>
  );
}
