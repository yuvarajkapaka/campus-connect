import Link from "next/link";
import { Pin } from "lucide-react";
import { cn } from "@/lib/cn";

export function Wordmark({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 rounded-btn px-2 py-1", className)}>
      <span className="flex size-6 items-center justify-center rounded-btn bg-accent text-on-accent">
        <Pin size={14} aria-hidden />
      </span>
      <span className="whitespace-nowrap font-display text-[17px] leading-none">
        Campus Connect
      </span>
    </Link>
  );
}
