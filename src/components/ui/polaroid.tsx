import { cn } from "@/lib/cn";
import { Developing, PaperTilt } from "./motion-bits";
import { Tag } from "./tag";

export type LostFoundItem = {
  status: "lost" | "found";
  caption: string;
  place: string;
  date: string;
  /** Real photo. Falls back to `placeholder` on a tinted block. */
  photo?: string;
  placeholder?: React.ReactNode;
};

const tilts = { left: "-rotate-[1.2deg]", none: "", right: "rotate-[0.9deg]" };

/** Lost & Found item. Photo up top, fat bottom margin with a handwritten caption. */
export function Polaroid({
  item,
  tilt = "none",
  action,
  className,
}: {
  item: LostFoundItem;
  tilt?: keyof typeof tilts;
  action?: React.ReactNode;
  className?: string;
}) {
  const lost = item.status === "lost";
  return (
    <PaperTilt>
    <article
      className={cn(
        "flex flex-col rounded-[3px] border border-line bg-surface p-2 pb-3",
        "transition-transform duration-200 ease-out-quiet hover:rotate-0",
        tilts[tilt],
        className,
      )}
    >
      <div
        className={cn(
          "relative flex aspect-square items-center justify-center overflow-hidden rounded-[2px]",
          lost ? "bg-accent-wash text-accent-text" : "bg-green-wash text-green-text",
        )}
      >
        {item.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.photo} alt={`Photo: ${item.caption}`} loading="lazy" className="size-full object-cover" />
        ) : (
          item.placeholder
        )}
        <Developing />
        <Tag tone={lost ? "accent" : "green"} className="absolute left-1.5 top-1.5">
          {lost ? "Lost" : "Found"}
        </Tag>
      </div>
      <h3 className="mt-2.5 px-0.5 font-hand text-[17px] font-medium leading-[21px]">{item.caption}</h3>
      <p className="meta mt-1 px-0.5 text-muted">
        {item.place} <span aria-hidden>·</span> {item.date}
      </p>
      {action ? <div className="mt-auto px-0.5 pt-2.5">{action}</div> : null}
    </article>
    </PaperTilt>
  );
}
