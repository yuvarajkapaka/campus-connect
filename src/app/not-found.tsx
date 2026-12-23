import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Wordmark } from "@/components/ui/wordmark";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col justify-center gap-6 px-4">
      <Wordmark href="/" className="self-center" />
      <EmptyState
        illustration="key"
        title="Nothing pinned here."
        line="This page does not exist, or somebody took it down."
        action={
          <Link href="/" className="inline-flex h-8 items-center rounded-btn bg-ink px-3 text-[13px] font-medium text-paper hover:bg-ink/85">
            Back to the board
          </Link>
        }
      />
    </main>
  );
}
