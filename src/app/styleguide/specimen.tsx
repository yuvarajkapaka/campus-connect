import { cn } from "@/lib/cn";

/** Renders the same children twice — once on light paper, once on dark. */
export function Specimen({
  children,
  className,
  stack,
}: {
  children: React.ReactNode;
  className?: string;
  /** Force light above dark instead of side by side (for wide specimens). */
  stack?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-card border border-line-strong",
        stack ? "" : "lg:grid-cols-2",
      )}
    >
      {(["light", "dark"] as const).map((theme) => (
        <div key={theme} data-theme={theme} className="min-w-0 bg-paper p-5 text-ink sm:p-6">
          <p className="meta mb-5 flex items-center gap-2 text-muted">
            <span
              aria-hidden
              className="inline-block size-2 rounded-full border border-line-strong bg-ink"
            />
            {theme}
          </p>
          <div className={className}>{children}</div>
        </div>
      ))}
    </div>
  );
}

export function Section({
  n,
  id,
  title,
  note,
  children,
}: {
  n: string;
  id: string;
  title: string;
  note: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-8 border-t border-line-strong pt-6">
      <div className="mb-6 grid gap-x-8 gap-y-2 md:grid-cols-[1fr_minmax(0,44ch)]">
        <h2 id={`${id}-h`} className="flex items-baseline gap-3 font-serif text-[32px] font-semibold leading-10">
          <span className="meta translate-y-[-5px] text-accent-text">{n}</span>
          {title}
        </h2>
        <p className="text-sm leading-[22px] text-muted md:pt-2.5">{note}</p>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** Mono caption above a group inside a specimen. */
export function Label({ children }: { children: React.ReactNode }) {
  return <p className="meta mb-2.5 text-muted">{children}</p>;
}
