"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { springFast } from "@/lib/motion";
import { Roll } from "./motion-bits";

/** Filter tabs. The underline slides between tabs instead of blinking. */
export function Tabs<T extends string>({
  id,
  label,
  tabs,
  value,
  onChange,
  className,
}: {
  /** Unique per page, so two tab bars never share an underline. */
  id: string;
  label: string;
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("flex gap-5 overflow-x-auto border-b border-line", className)}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative -mb-px flex h-9 shrink-0 items-center gap-1.5 text-sm transition-colors duration-150",
              active ? "font-medium text-ink" : "text-muted hover:text-ink",
            )}
          >
            {tab.label}
            {tab.count !== undefined ? (
              <span className="meta text-[10px] text-muted"><Roll value={tab.count} /></span>
            ) : null}
            {active ? (
              <motion.span
                layoutId={`${id}-underline`}
                transition={springFast}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-accent"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
