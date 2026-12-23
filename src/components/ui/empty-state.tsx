import { cn } from "@/lib/cn";

const svg = {
  width: 120,
  height: 88,
  viewBox: "0 0 120 88",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** A notice board with one pin, one scrap and a cobweb. */
function QuietBoard() {
  return (
    <svg {...svg}>
      <rect x="14" y="8" width="92" height="58" rx="3" />
      <path d="M32 66v14M88 66v14" />
      <path d="M6 80h108" strokeDasharray="2 5" />
      {/* cobweb, top-right */}
      <path d="M106 24c-8 0-14-6-14-16M106 17c-4 0-7-3-7-9M105 9 94 20" className="text-line-strong" />
      {/* scrap hanging by one corner */}
      <g className="sway">
        <path d="m43 29 17-3 3 15-6 5-11 2z" />
        <path d="m57 46 .5-5.5L63 41" />
        <path d="M48 35.5 56 34M49 40l5-.8" className="text-line-strong" />
      </g>
      <circle cx="51.5" cy="29.5" r="3" fill="var(--accent)" stroke="none" />
      {/* holes where notices used to be */}
      <path d="M78 34h.01M30 50h.01M86 52h.01M27 22h.01" strokeWidth="2.5" className="text-line-strong" />
    </svg>
  );
}

/** A key inside a dashed "something goes here" outline. */
function MissingKey() {
  return (
    <svg {...svg}>
      <rect x="16" y="12" width="88" height="56" rx="3" strokeDasharray="3 5" className="text-line-strong" />
      <circle cx="44" cy="40" r="11" />
      <circle cx="40.5" cy="40" r="2.5" fill="var(--accent)" stroke="none" />
      <path d="M55 40h31M74 40v8M82 40v6" />
      <path d="M6 80h108" strokeDasharray="2 5" />
    </svg>
  );
}

/** One bubble sent, one still waiting. */
function WaitingBubbles() {
  return (
    <svg {...svg}>
      <path d="M18 14h46a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H32l-9 7v-7h-5a5 5 0 0 1-5-5V19a5 5 0 0 1 5-5z" />
      <path d="M24 24h28M24 31h18" className="text-line-strong" />
      <rect x="58" y="48" width="48" height="24" rx="5" strokeDasharray="3 5" className="text-line-strong" />
      <circle cx="74" cy="60" r="1.75" fill="var(--accent)" stroke="none" />
      <circle cx="82" cy="60" r="1.75" fill="currentColor" stroke="none" className="text-line-strong" />
      <circle cx="90" cy="60" r="1.75" fill="currentColor" stroke="none" className="text-line-strong" />
    </svg>
  );
}

const art = { board: QuietBoard, key: MissingKey, chat: WaitingBubbles };

export function EmptyState({
  illustration = "board",
  title,
  line,
  action,
  className,
}: {
  illustration?: keyof typeof art;
  title: string;
  /** The witty second line. One sentence. */
  line: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const Art = art[illustration];
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-card border border-dashed border-line-strong px-6 py-8 text-center",
        className,
      )}
    >
      <span className="text-muted">
        <Art />
      </span>
      <h3 className="mt-3 font-serif text-[23px] font-semibold leading-7">{title}</h3>
      <p className="mt-0.5 max-w-[32ch] text-sm text-muted">{line}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
