import { redirect } from "next/navigation";
import { Pin } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Wordmark } from "@/components/ui/wordmark";
import { getUser } from "@/lib/auth";
import { todayLabel } from "@/lib/format";

const pinned = [
  { tone: "bg-sticky-yellow", tilt: "-rotate-[1.2deg]", meta: "Hostel · 3h ago", text: "Block C water off tomorrow, 2 to 4 pm. Fill your buckets tonight." },
  { tone: "bg-sticky-blue", tilt: "rotate-[0.8deg]", meta: "Team Finder · 1 spot open", text: "Three frontend people need one backend person. Urgently." },
  { tone: "bg-sticky-green", tilt: "-rotate-[0.5deg]", meta: "Found · LH-3, last bench", text: "Casio fx-991ES, name scratched off. Claim it before the mid-sems." },
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect("/");

  return (
    <div className="mx-auto grid min-h-dvh max-w-[1100px] lg:grid-cols-[1fr_440px]">
      {/* the board, as a preview */}
      <aside className="hidden flex-col justify-between border-r border-line px-10 py-8 lg:flex">
        <Wordmark href="/login" className="-ml-2 self-start" />
        <div>
          <p className="meta text-muted">{todayLabel()} · The campus notice board, online</p>
          <h1 className="mt-2 max-w-[13ch] font-serif text-[64px] font-semibold leading-[1.02] tracking-[-0.02em]">
            Everything pinned up on campus, <em>in one place.</em>
          </h1>
          <ul className="mt-9 grid max-w-[460px] gap-4">
            {pinned.map((p) => (
              <li
                key={p.text}
                className={`relative rounded-[2px] border border-ink/10 px-4 py-3 text-ink ${p.tone} ${p.tilt}`}
              >
                <Pin size={14} aria-hidden className="absolute -top-2 left-4 text-accent-text" />
                <p className="meta text-ink/70">{p.meta}</p>
                <p className="mt-0.5 font-hand text-[19px] leading-6">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="meta text-muted">Notices · Events · Team Finder · Lost &amp; Found · Chats</p>
      </aside>

      <main className="flex flex-col px-5 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between">
          <Wordmark href="/login" className="-ml-2 lg:invisible" />
          <ThemeToggle />
        </div>
        <div className="my-auto py-10">{children}</div>
      </main>
    </div>
  );
}
