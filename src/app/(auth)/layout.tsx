import { Fragment } from "react";
import { redirect } from "next/navigation";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Wordmark } from "@/components/ui/wordmark";
import { getUser } from "@/lib/auth";
import { eventParts, todayLabel } from "@/lib/format";
import { BoardPreview } from "./board-preview";

const headline = ["Everything", "pinned", "up", "on", "campus,"];
const punch = ["in", "one", "place."];

/** One word of the headline, coming up a beat after the one before it. */
function Word({ i, children }: { i: number; children: string }) {
  return (
    <span className="word" style={{ "--i": i } as React.CSSProperties}>
      {children}
    </span>
  );
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect("/");

  return (
    <div className="mx-auto grid min-h-dvh max-w-[1100px] lg:grid-cols-[1fr_440px]">
      {/* the board, as a preview */}
      <aside className="hidden flex-col justify-between border-r border-line px-10 py-8 lg:flex">
        <Wordmark href="/login" className="-ml-2 self-start" />
        <div>
          <p className="settle-in meta text-muted">{todayLabel()} · The campus notice board, online</p>
          <h1 className="hero mb-9 mt-2 max-w-[14ch] font-serif text-[60px] font-semibold leading-[1.02] tracking-[-0.02em]">
            {headline.map((w, i) => (
              <Fragment key={w}>
                <Word i={i}>{w}</Word>{" "}
              </Fragment>
            ))}
            <em className="whitespace-nowrap">
              {punch.map((w, i) => (
                <Fragment key={w}>
                  {i ? " " : null}
                  <Word i={headline.length + i}>{w}</Word>
                </Fragment>
              ))}
            </em>
          </h1>
          <BoardPreview {...eventParts(Date.now())} />
        </div>
        <p className="meta text-muted">Notices · Events · Team Finder · Lost &amp; Found · Chats</p>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between">
          <Wordmark href="/login" className="-ml-2 lg:invisible" />
          <ThemeToggle />
        </div>
        <div style={{ "--i": 2 } as React.CSSProperties} className="settle-in my-auto py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
