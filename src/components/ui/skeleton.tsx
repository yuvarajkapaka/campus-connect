import { cn } from "@/lib/cn";
import { Card } from "./card";

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block", className)} />;
}

/** Same box model as PostCard, so nothing jumps when the real post lands. */
export function PostSkeleton() {
  return (
    <Card className="p-4" as="div">
      <div role="status" aria-label="Loading post">
        <div className="flex items-start gap-2.5">
          <Bone className="size-8 !rounded-btn" />
          <div className="flex-1 pt-0.5">
            <Bone className="h-3.5 w-32" />
            <Bone className="mt-2 h-2.5 w-44" />
          </div>
        </div>
        <Bone className="mt-4 h-3.5 w-full" />
        <Bone className="mt-2.5 h-3.5 w-[92%]" />
        <Bone className="mt-2.5 h-3.5 w-[58%]" />
        <div className="mt-4 flex gap-5 pb-1.5">
          <Bone className="h-3 w-9" />
          <Bone className="h-3 w-12" />
          <Bone className="h-3 w-12" />
        </div>
      </div>
    </Card>
  );
}

/** Same box model as EventTicket. */
export function TicketSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading event"
      className="flex rounded-card border border-line bg-surface"
    >
      <div className="flex w-[76px] shrink-0 flex-col items-center justify-center gap-2 py-4">
        <Bone className="h-2.5 w-7" />
        <Bone className="h-8 w-9" />
        <Bone className="h-2 w-6" />
      </div>
      <div className="flex-1 border-l border-dashed border-line-strong px-4 py-3.5">
        <Bone className="h-5 w-24" />
        <Bone className="mt-3 h-5 w-[70%]" />
        <Bone className="mt-3.5 h-2.5 w-[55%]" />
      </div>
    </div>
  );
}
