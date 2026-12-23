import { cn } from "@/lib/cn";
import { Roll } from "./motion-bits";

export type Tone = "neutral" | "accent" | "green" | "blue" | "yellow";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong bg-surface text-muted",
  accent: "border-accent-text/30 bg-accent-wash text-accent-text",
  green: "border-green-text/30 bg-green-wash text-green-text",
  blue: "border-blue-text/30 bg-blue-wash text-blue-text",
  yellow: "border-yellow-text/35 bg-yellow-wash text-yellow-text",
};

/** Small mono label: departments, clubs, statuses. */
export function Tag({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "meta inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-[3px] border px-1.5",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Skill chip for Team Finder notes — sits on coloured paper, so it borrows the ink colour. */
export function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="meta inline-flex h-5 items-center whitespace-nowrap rounded-[3px] border border-ink/25 px-1.5 text-ink/80">
      {children}
    </span>
  );
}

/** Mono count badge for nav items and tabs. */
export function Count({ children }: { children: React.ReactNode }) {
  return (
    <span className="meta inline-flex h-4 min-w-4 items-center justify-center rounded-[3px] bg-accent px-1 text-[10px] text-on-accent">
      {typeof children === "number" ? <Roll value={children} /> : children}
    </span>
  );
}
