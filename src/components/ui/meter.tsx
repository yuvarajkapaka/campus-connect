import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { MeterFill } from "./motion-bits";

export type AttendanceStatus = "safe" | "close" | "short";

export function statusOf(pct: number, min = 75): AttendanceStatus {
  if (pct < min) return "short";
  if (pct < min + 5) return "close";
  return "safe";
}

// Fill carries the status; the track is a lighter step of the same colour, so state reads across the bar.
export const fills: Record<AttendanceStatus, string> = {
  safe: "var(--green-text)",
  close: "var(--accent)",
  short: "var(--red-text)",
};

const labels: Record<AttendanceStatus, { text: string; icon: typeof CircleCheck; className: string }> = {
  safe: { text: "Safe", icon: CircleCheck, className: "text-green-text" },
  close: { text: "Close", icon: TriangleAlert, className: "text-accent-text" },
  short: { text: "Short", icon: CircleAlert, className: "text-red-text" },
};

/** A single ratio against the 75% rule. The tick marks the line you must stay above. */
export function Meter({
  value,
  min = 75,
  label,
  thin,
  delay,
  className,
}: {
  /** 0–100 */
  value: number;
  min?: number;
  /** Accessible name, e.g. "Operating Systems attendance" */
  label: string;
  thin?: boolean;
  /** Seconds before the fill draws in, to follow a staggered list. */
  delay?: number;
  className?: string;
}) {
  const status = statusOf(value, min);
  const fill = fills[status];
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${Math.round(value)}%, ${labels[status].text.toLowerCase()}`}
      className={cn("relative w-full", thin ? "h-1.5" : "h-2", className)}
    >
      <span
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{ background: `color-mix(in srgb, ${fill} 18%, var(--surface))` }}
      />
      <MeterFill value={value} color={fill} delay={delay} />
      {/* the 75% line */}
      <span
        aria-hidden
        className="absolute -inset-y-1 w-px bg-ink/55"
        style={{ left: `${min}%` }}
      />
    </div>
  );
}

export function StatusLabel({ value, min = 75 }: { value: number; min?: number }) {
  const s = labels[statusOf(value, min)];
  return (
    <span className={cn("meta inline-flex items-center gap-1", s.className)}>
      <s.icon size={12} aria-hidden />
      {s.text}
    </span>
  );
}
