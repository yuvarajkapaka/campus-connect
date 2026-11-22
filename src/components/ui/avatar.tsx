import { cn } from "@/lib/cn";
import { initials } from "@/lib/names";
import type { Tone } from "./tag";

const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-ink",
  accent: "bg-accent-wash text-accent-text",
  green: "bg-green-wash text-green-text",
  blue: "bg-blue-wash text-blue-text",
  yellow: "bg-yellow-wash text-yellow-text",
};

const order: Tone[] = ["green", "blue", "yellow", "accent", "neutral"];

/** Initials on a soft square. Tone is stable per name unless overridden. */
export function Avatar({
  name,
  tone,
  size = 32,
  className,
}: {
  name: string;
  tone?: Tone;
  size?: 24 | 32 | 40;
  className?: string;
}) {
  const hash = [...name].reduce((n, c) => n + c.charCodeAt(0), 0);
  const t = tone ?? order[hash % order.length];
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-btn font-mono font-medium tracking-wide",
        size === 24 ? "text-[9px]" : size === 32 ? "text-[11px]" : "text-[13px]",
        tones[t],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
