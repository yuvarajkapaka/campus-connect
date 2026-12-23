import type { Metadata } from "next";
import {
  CalendarDays,
  Calculator,
  CornerDownLeft,
  Headphones,
  KeyRound,
  MessagesSquare,
  Newspaper,
  PackageSearch,
  Pin,
  Plus,
  Search,
  Umbrella,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import { Card, PostCard, type Post } from "@/components/ui/card";
import { ChatBubble, ChatComposer, ChatDay, ChatMeta } from "@/components/ui/chat";
import { EmptyState } from "@/components/ui/empty-state";
import { EventTicket, type EventInfo } from "@/components/ui/event-ticket";
import { Input, Select, Textarea } from "@/components/ui/field";
import { Kbd } from "@/components/ui/kbd";
import { ModKey } from "@/components/ui/mod-key";
import { Polaroid, type LostFoundItem } from "@/components/ui/polaroid";
import { PostSkeleton, TicketSkeleton } from "@/components/ui/skeleton";
import { StickyNote, type TeamRequest } from "@/components/ui/sticky-note";
import { Chip, Count, Tag } from "@/components/ui/tag";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { PinDropDemo } from "./motion-demo";
import { Label, Section, Specimen } from "./specimen";

export const metadata: Metadata = { title: "Styleguide" };

/* ---------------------------------------------------------------- demo data */

const posts: Post[] = [
  {
    author: "Ananya Reddy",
    dept: "CSE",
    year: "3rd yr",
    time: "2h ago",
    club: { name: "Coding Club", tone: "blue" },
    pinned: true,
    title: "Techtonic '26 registrations close this Friday",
    body: "Hackathon teams are capped at four. If you are still short of a backend person, check Team Finder before you panic-message the batch group. Problem statements drop Thursday, 6 pm.",
    replies: 23,
    saved: true,
  },
  {
    author: "Karthik Iyer",
    dept: "MECH",
    year: "2nd yr",
    time: "38m ago",
    body: "Whoever borrowed the vernier calipers from Workshop Bay 2 on Friday — Sharma sir is doing a headcount tomorrow at 9. Just put them back, no questions asked.",
    replies: 7,
  },
];

const events: EventInfo[] = [
  {
    month: "Nov",
    day: "21",
    weekday: "Sat",
    title: "Techtonic '26: 24-hour hackathon",
    club: { name: "Coding Club", tone: "blue" },
    time: "9:00 am",
    venue: "CS Lab 4",
    going: 184,
    stub: "Teams of 4",
  },
  {
    month: "Nov",
    day: "18",
    weekday: "Wed",
    title: "Open mic night at the amphitheatre",
    club: { name: "Swaranjali", tone: "green" },
    time: "6:30 pm",
    venue: "Open Air Theatre",
    going: 96,
    stub: "Free entry",
  },
  {
    month: "Dec",
    day: "04",
    weekday: "Fri",
    title: "Rangmanch auditions, round one",
    club: { name: "Nautanki", tone: "yellow" },
    time: "4:00 pm",
    venue: "Seminar Hall 2",
    going: 41,
    stub: "12 slots left",
  },
];

const requests: TeamRequest[] = [
  {
    title: "Need 2 more for SIH '26",
    body: "We have the idea (crop-disease detection for mandi traders) and a half-working model. Missing someone who can make it look less like a college project.",
    skills: ["React Native", "Figma", "FastAPI"],
    author: "Farhan Sheikh",
    dept: "CSE",
    year: "3rd yr",
    spots: "2 of 6 spots open",
    deadline: "By 25 Nov",
  },
  {
    title: "Drummer wanted, Rangmanch set",
    body: "Three-song set, mostly Indian Ocean covers. We practise in the music room after 8. Own sticks appreciated, own kit not required.",
    skills: ["Drums", "Cajon"],
    author: "Aditi Nair",
    dept: "ECE",
    year: "2nd yr",
    spots: "1 spot open",
    deadline: "By 30 Nov",
  },
  {
    title: "Robocon chassis team",
    body: "Looking for someone who actually enjoys SolidWorks. Machining access sorted, sponsor sorted, sleep not sorted.",
    skills: ["SolidWorks", "Welding", "Arduino"],
    author: "Rohan Deshmukh",
    dept: "MECH",
    year: "4th yr",
    spots: "3 of 8 spots open",
  },
];

const items: (LostFoundItem & { tilt: "left" | "right" | "none" })[] = [
  {
    status: "lost",
    caption: "Black Boat earphones",
    place: "Central Library, 2F",
    date: "14 Nov",
    placeholder: <Headphones size={44} strokeWidth={1.25} aria-hidden />,
    tilt: "left",
  },
  {
    status: "found",
    caption: "Casio fx-991ES, name scratched off",
    place: "LH-3, last bench",
    date: "15 Nov",
    placeholder: <Calculator size={44} aria-hidden />,
    tilt: "right",
  },
  {
    status: "found",
    caption: "Room key, red thread",
    place: "Nescafe kiosk",
    date: "16 Nov",
    placeholder: <KeyRound size={44} aria-hidden />,
    tilt: "none",
  },
  {
    status: "lost",
    caption: "Blue umbrella, bent spoke",
    place: "Bus stop, Gate 2",
    date: "12 Nov",
    placeholder: <Umbrella size={44} aria-hidden />,
    tilt: "left",
  },
];

const toc = [
  ["01", "colour", "Colour"],
  ["02", "type", "Type"],
  ["03", "buttons", "Buttons"],
  ["04", "inputs", "Inputs"],
  ["05", "tags", "Tags"],
  ["06", "cards", "Cards"],
  ["07", "ticket", "Event ticket"],
  ["08", "sticky", "Sticky note"],
  ["09", "polaroid", "Polaroid"],
  ["10", "chat", "Chat"],
  ["11", "empty", "Empty & loading"],
  ["12", "motion", "Motion & keys"],
] as const;

/* ------------------------------------------------------------------ pieces */

type SwatchInfo = { name: string; token: string; light: string; dark: string; use: string };

const core: SwatchInfo[] = [
  { name: "Paper", token: "paper", light: "#F1F2EE", dark: "#0F131A", use: "Page background" },
  { name: "Surface", token: "surface", light: "#FFFFFF", dark: "#171C25", use: "Cards, inputs" },
  { name: "Sunken", token: "sunken", light: "#E7E9E3", dark: "#202734", use: "Hover, their chat bubble" },
  { name: "Ink", token: "ink", light: "#18202E", dark: "#E6E9EE", use: "Text, primary button" },
  { name: "Muted", token: "muted", light: "#5A6271", dark: "#98A1B1", use: "Meta, hints" },
  { name: "Line", token: "line", light: "#DCDFD8", dark: "#262E3B", use: "Borders, rules" },
];

const accents: SwatchInfo[] = [
  { name: "Marigold", token: "accent", light: "#F2A33A", dark: "#F2A33A", use: "Pins, post button, counts, highlighter" },
  { name: "Green", token: "green", light: "#2D6A4F", dark: "#2D6A4F", use: "Found, cultural clubs" },
  { name: "Ink blue", token: "blue", light: "#2B5797", dark: "#2B5797", use: "Tech clubs, links, focus rings" },
  { name: "Red", token: "red", light: "#B83A2B", dark: "#B83A2B", use: "Errors only" },
  { name: "Sticky yellow", token: "yellow", light: "#E9C04A", dark: "#E9C04A", use: "Team Finder paper" },
];

function Swatches({ list, theme }: { list: SwatchInfo[]; theme: "light" | "dark" }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
      {list.map((s) => (
        <li key={s.token}>
          <span
            aria-hidden
            className="block h-12 rounded-btn border border-line-strong"
            style={{ background: `var(--${s.token})` }}
          />
          <p className="mt-2 text-[13px] font-medium leading-4">{s.name}</p>
          <p className="meta text-muted">{s[theme]}</p>
          <p className="mt-0.5 text-xs text-muted">{s.use}</p>
        </li>
      ))}
    </ul>
  );
}

function NavRow({
  icon,
  label,
  active,
  count,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  count?: number;
}) {
  return (
    <a
      href="#cards"
      aria-current={active ? "page" : undefined}
      className={
        "flex h-8 items-center gap-2.5 rounded-btn px-2 text-sm transition-colors duration-150 " +
        (active ? "bg-sunken font-medium text-ink" : "text-muted hover:bg-sunken hover:text-ink")
      }
    >
      {icon}
      <span className="flex-1">{label}</span>
      {count ? <Count>{count}</Count> : null}
    </a>
  );
}

/* -------------------------------------------------------------------- page */

export default function Styleguide() {
  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-8">
      {/* masthead */}
      <header className="border-b-2 border-ink pb-6 pt-6">
        <div className="flex items-center justify-between gap-4">
          <p className="meta text-muted">
            Campus Connect <span aria-hidden>/</span> Styleguide v0.1{" "}
            <span className="hidden sm:inline">
              <span aria-hidden>·</span> Mon 16 Nov 2026
            </span>
          </p>
          <ThemeToggle />
        </div>
        <h1 className="mt-8 max-w-[14ch] font-serif text-[48px] font-semibold leading-none tracking-[-0.02em] sm:text-[76px]">
          The notice board, <em>itemised.</em>
        </h1>
        <p className="mt-5 max-w-[58ch] text-base leading-[26px] text-muted">
          Every colour, typeface and component the app is allowed to use, each shown on light and
          dark paper. If a page needs something that is not on this sheet, it gets added here
          first.
        </p>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[168px_minmax(0,1fr)]">
        {/* contents */}
        <nav aria-label="Styleguide sections" className="lg:sticky lg:top-8 lg:self-start">
          <p className="meta mb-2 text-muted">Contents</p>
          <ol className="grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-1">
            {toc.map(([n, id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="group flex items-baseline gap-2.5 rounded-btn py-1 text-sm text-ink hover:text-accent-text"
                >
                  <span className="meta text-muted group-hover:text-accent-text">{n}</span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <main className="flex min-w-0 flex-col gap-16">
          {/* 01 */}
          <Section
            n="01"
            id="colour"
            title="Colour"
            note="Blue-black fountain-pen ink on grey-white exam paper; at night, chalk on a blackboard. Marigold is the one loud colour. Green, blue and yellow only ever label things — a club, a status, a sticky note. Red is kept for errors."
          >
            <div className="grid overflow-hidden rounded-card border border-line-strong lg:grid-cols-2">
              {(["light", "dark"] as const).map((theme) => (
                <div key={theme} data-theme={theme} className="bg-paper p-5 text-ink sm:p-6">
                  <p className="meta mb-5 text-muted">{theme}</p>
                  <Swatches list={core} theme={theme} />
                  <div className="my-5 border-t border-dashed border-line-strong" />
                  <Swatches list={accents} theme={theme} />
                </div>
              ))}
            </div>
            <Specimen>
              <Label>Marigold as text uses a deep turmeric so it passes AA</Label>
              <p className="text-sm">
                <span className="font-medium text-accent-text">3 new replies</span> on your notice.{" "}
                <a href="#colour" className="text-blue-text underline underline-offset-2">
                  Links are ink blue
                </a>
                , underlined, never marigold.{" "}
                <span className="text-red-text">Errors are red.</span>
              </p>
            </Specimen>
          </Section>

          {/* 02 */}
          <Section
            n="02"
            id="type"
            title="Type"
            note="Abhaya Libre for anything you would read on a poster. Atma for what people scribble by hand: sticky notes and polaroid captions. Atomic Age only for the wordmark and ticket dates. IBM Plex Sans for everything you operate, JetBrains Mono for the facts. None of the brand fonts has an italic, so emphasis is a marigold highlighter stroke."
          >
            <Specimen>
              <Label>Abhaya Libre · headings</Label>
              <p className="font-serif text-[42px] font-semibold leading-[1.05] tracking-[-0.015em]">
                Mess menu, <em>revised again</em>
              </p>
              <p className="mt-3 font-serif text-[28px] font-semibold leading-8">
                Rangmanch auditions open to all years
              </p>
              <p className="mt-2 font-serif text-[22px] font-medium leading-7">
                Library hours extended through end-sems
              </p>

              <div className="my-5 border-t border-dashed border-line-strong" />
              <Label>Atma · handwriting</Label>
              <p className="font-hand text-[22px] font-semibold leading-7">Need 2 more for SIH &apos;26</p>
              <p className="mt-1 font-hand text-[16px] leading-6 text-ink/85">
                Sensor rig is on the EEE terrace. Bring snacks, not excuses.
              </p>

              <div className="my-5 border-t border-dashed border-line-strong" />
              <Label>Atomic Age · wordmark and ticket dates</Label>
              <p className="flex items-baseline gap-5 font-display">
                <span className="text-[26px] leading-none">Campus Connect</span>
                <span className="text-[40px] leading-none">21</span>
              </p>

              <div className="my-5 border-t border-dashed border-line-strong" />
              <Label>IBM Plex Sans · body and UI</Label>
              <p className="text-[15px] leading-6">
                The placement cell has moved the Infosys pre-placement talk to LH-1 because
                Seminar Hall 2 is, once again, double-booked. Carry your ID card.
              </p>
              <p className="mt-2 text-sm text-muted">
                Secondary copy sits at 14px in muted ink. Still readable, clearly quieter.
              </p>

              <div className="my-5 border-t border-dashed border-line-strong" />
              <Label>JetBrains Mono · meta</Label>
              <p className="meta text-muted">ECE · 2nd yr · 14 Nov, 6:30 pm · 96 going</p>

              <div className="my-5 border-t border-dashed border-line-strong" />
              <table className="w-full text-left">
                <caption className="sr-only">Type scale</caption>
                <tbody className="meta text-muted">
                  {[
                    ["Display", "Abhaya 40–76 / 1.0, semibold"],
                    ["Section", "Abhaya 32 / 40"],
                    ["Card title", "Abhaya 22 / 26, semibold"],
                    ["Sticky note", "Atma 21 / 25 title, 15 / 22 body"],
                    ["Ticket date", "Atomic Age 24–34"],
                    ["Body", "Plex Sans 15 / 24"],
                    ["UI", "Plex Sans 13–14 / 20, medium"],
                    ["Meta", "Mono 11 / 16, +4% tracking"],
                  ].map(([a, b]) => (
                    <tr key={a} className="border-t border-line first:border-0">
                      <th scope="row" className="py-1.5 pr-4 font-normal text-ink">
                        {a}
                      </th>
                      <td className="py-1.5">{b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Specimen>
          </Section>

          {/* 03 */}
          <Section
            n="03"
            id="buttons"
            title="Buttons"
            note="4px corners, no shadow, a 1px nudge on press. Accent is rationed: one per screen, for the thing that puts something on the board."
          >
            <Specimen>
              <Label>Variants</Label>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="accent">
                  <Pin size={14} aria-hidden />
                  Pin it
                </Button>
                <Button>RSVP</Button>
                <Button variant="secondary">Save draft</Button>
                <Button variant="ghost">Cancel</Button>
              </div>

              <div className="mt-6">
                <Label>Sizes</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary">
                    I&apos;m in
                  </Button>
                  <Button size="md" variant="secondary">
                    I&apos;m in
                  </Button>
                  <Button size="lg" variant="secondary">
                    I&apos;m in
                  </Button>
                  <IconButton label="New post" variant="secondary">
                    <Plus size={16} aria-hidden />
                  </IconButton>
                  <IconButton label="Search">
                    <Search size={16} aria-hidden />
                  </IconButton>
                </div>
              </div>

              <div className="mt-6">
                <Label>Disabled · with shortcut</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="accent" disabled>
                    Pin it
                  </Button>
                  <Button disabled>RSVP</Button>
                  <Button variant="secondary">
                    New post <Kbd>N</Kbd>
                  </Button>
                </div>
              </div>
            </Specimen>
          </Section>

          {/* 04 */}
          <Section
            n="04"
            id="inputs"
            title="Inputs"
            note="Labels always visible, placeholders only as examples. Errors say what to do next, in the same voice as the rest of the app."
          >
            <Specimen className="grid gap-4">
              <Input
                label="What's the notice?"
                placeholder="e.g. Carpool to Secunderabad station, Friday 5 pm"
                aside="0/120"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label="Department" defaultValue="CSE">
                  {["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT"].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
                <Input
                  label="Roll number"
                  defaultValue="21BCE10"
                  error="That looks short. Roll numbers have 9 characters."
                />
              </div>
              <Textarea
                label="Details"
                aside="Optional"
                hint="Venue, time, who to ping. The stuff people will ask in replies anyway."
                defaultValue="Leaving from Gate 2. Three seats, split the fare."
              />
              <Input label="College email" defaultValue="ananya@campus.ac.in" disabled />
            </Specimen>
          </Section>

          {/* 05 */}
          <Section
            n="05"
            id="tags"
            title="Tags"
            note="Mono, uppercase, 20px tall. Colour means category, and a category keeps its colour everywhere it shows up."
          >
            <Specimen>
              <Label>Departments and years · neutral</Label>
              <div className="flex flex-wrap gap-1.5">
                {["CSE", "ECE", "MECH", "CIVIL", "3rd yr", "Hosteller"].map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
              <div className="mt-5">
                <Label>Clubs and statuses · tinted</Label>
                <div className="flex flex-wrap gap-1.5">
                  <Tag tone="blue">Coding Club</Tag>
                  <Tag tone="blue">Robotics Club</Tag>
                  <Tag tone="green">Swaranjali</Tag>
                  <Tag tone="green">NSS</Tag>
                  <Tag tone="yellow">Nautanki</Tag>
                  <Tag tone="yellow">E-Cell</Tag>
                  <Tag tone="accent">Lost</Tag>
                  <Tag tone="green">Found</Tag>
                  <Tag tone="accent">Closes today</Tag>
                </div>
              </div>
              <div className="mt-5">
                <Label>Counts · avatars</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <Count>3</Count>
                  <Count>12</Count>
                  <Avatar name="Ananya Reddy" size={24} />
                  <Avatar name="Karthik Iyer" />
                  <Avatar name="Sneha Kulkarni" />
                  <Avatar name="Farhan Sheikh" size={40} />
                </div>
              </div>
            </Specimen>
          </Section>

          {/* 06 */}
          <Section
            n="06"
            id="cards"
            title="Cards"
            note="White on paper with a single 1px line. No shadows, 6px corners. The feed post is the workhorse; who, which department and when sit in one mono line under the name."
          >
            <Specimen className="flex flex-col gap-3">
              <Label>Feed post · pinned, then plain</Label>
              {posts.map((p) => (
                <PostCard key={p.author} post={p} />
              ))}
            </Specimen>
            <Specimen className="grid gap-5 sm:grid-cols-[168px_minmax(0,1fr)]">
              <div>
                <Label>Left nav</Label>
                <div className="flex flex-col gap-0.5">
                  <NavRow icon={<Newspaper size={16} aria-hidden />} label="Board" active />
                  <NavRow icon={<CalendarDays size={16} aria-hidden />} label="Events" />
                  <NavRow icon={<Users size={16} aria-hidden />} label="Team Finder" />
                  <NavRow icon={<PackageSearch size={16} aria-hidden />} label="Lost & Found" />
                  <NavRow icon={<MessagesSquare size={16} aria-hidden />} label="Chats" count={3} />
                </div>
              </div>
              <div>
                <Label>Plain card · right-column list</Label>
                <Card className="divide-y divide-line">
                  {[
                    ["Sneha Kulkarni", "Anyone has DBMS unit 4 notes?", "12m"],
                    ["Placement Cell", "Infosys PPT moved to LH-1", "1h"],
                    ["Hostel Block C", "Water off 2–4 pm tomorrow", "3h"],
                  ].map(([who, what, when]) => (
                    <div key={what} className="flex items-center gap-2.5 px-3 py-2.5">
                      <Avatar name={who} size={24} />
                      <p className="min-w-0 flex-1 truncate text-sm">{what}</p>
                      <span className="meta text-muted">{when}</span>
                    </div>
                  ))}
                </Card>
              </div>
            </Specimen>
          </Section>

          {/* 07 */}
          <Section
            n="07"
            id="ticket"
            title="Event ticket"
            note="Date on the stub, details on the body, a perforation between them. The compact version is for the Happening today column."
          >
            <Specimen className="flex flex-col gap-3">
              <Label>Full</Label>
              {events.map((e) => (
                <EventTicket key={e.title} event={e} />
              ))}
              <div className="mt-3">
                <Label>Compact · right column</Label>
                <div className="flex max-w-[300px] flex-col gap-2">
                  <EventTicket event={events[1]} compact />
                  <EventTicket event={events[0]} compact />
                </div>
              </div>
            </Specimen>
          </Section>

          {/* 08 */}
          <Section
            n="08"
            id="sticky"
            title="Sticky note"
            note="Team Finder requests. Coloured paper, a strip of tape, a degree of tilt at most. Skills are chips so you can scan a wall of these in seconds."
          >
            <Specimen stack className="grid gap-x-5 gap-y-7 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              <StickyNote request={requests[0]} paper="yellow" tilt="left" />
              <StickyNote request={requests[1]} paper="green" tilt="right" />
              <StickyNote request={requests[2]} paper="blue" />
            </Specimen>
            <Specimen>
              <Label>Skill chips on their own</Label>
              <div className="flex flex-wrap gap-1.5">
                {["Python", "Figma", "Video editing", "Public speaking", "PCB design"].map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
              </div>
            </Specimen>
          </Section>

          {/* 09 */}
          <Section
            n="09"
            id="polaroid"
            title="Polaroid"
            note="Lost & Found. Square photo, fat bottom margin, caption in Atma like it was written on the border. Icons stand in here until real photos are uploaded."
          >
            <Specimen stack className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {items.map(({ tilt, ...item }) => (
                <Polaroid key={item.caption} item={item} tilt={tilt} />
              ))}
            </Specimen>
          </Section>

          {/* 10 */}
          <Section
            n="10"
            id="chat"
            title="Chat"
            note="Flat bubbles: yours in ink, theirs in sunken paper. No gradients, no avatars on every line. The last bubble in a run gets a squared corner."
          >
            <Specimen>
              <div className="mx-auto flex max-w-[380px] flex-col gap-1">
                <div className="mb-2 flex items-center gap-2.5 border-b border-line pb-3">
                  <Avatar name="Rohan Deshmukh" />
                  <div>
                    <p className="text-sm font-medium leading-5">Rohan Deshmukh</p>
                    <p className="meta text-muted">MECH · 4th yr · Robocon</p>
                  </div>
                </div>
                <ChatDay>Today</ChatDay>
                <ChatBubble from="them">saw your reply on the chassis note</ChatBubble>
                <ChatBubble from="them" tail>
                  have you used SolidWorks for sheet metal before?
                </ChatBubble>
                <ChatMeta from="them">4:12 pm</ChatMeta>
                <ChatBubble from="me">Yes, did the baja roll cage last year</ChatBubble>
                <ChatBubble from="me" tail>
                  Can come by the workshop after my 5 pm lab
                </ChatBubble>
                <ChatMeta from="me">4:15 pm · Seen</ChatMeta>
                <ChatBubble from="them" tail>
                  perfect. bay 2, bring your ID, Sharma sir is on a headcount spree
                </ChatBubble>
                <div className="mt-3">
                  <ChatComposer placeholder="Message Rohan" />
                </div>
              </div>
            </Specimen>
          </Section>

          {/* 11 */}
          <Section
            n="11"
            id="empty"
            title="Empty & loading"
            note="An empty screen gets one drawn line illustration, one dry sentence and one way out. Skeletons copy the real layout so nothing jumps when data arrives."
          >
            <Specimen stack className="grid gap-4 md:grid-cols-3">
              <EmptyState
                illustration="board"
                title="No events yet."
                line="Suspiciously quiet campus."
                action={
                  <Button variant="secondary" size="sm">
                    <Plus size={14} aria-hidden />
                    Post an event
                  </Button>
                }
              />
              <EmptyState
                illustration="key"
                title="Nothing lost."
                line="Either everyone is careful or nobody has checked their pockets."
                action={
                  <Button variant="secondary" size="sm">
                    Report an item
                  </Button>
                }
              />
              <EmptyState
                illustration="chat"
                title="No chats yet."
                line="Reply to a notice and it shows up here."
              />
            </Specimen>
            <Specimen className="flex flex-col gap-3">
              <Label>Skeletons</Label>
              <PostSkeleton />
              <TicketSkeleton />
            </Specimen>
          </Section>

          {/* 12 */}
          <Section
            n="12"
            id="motion"
            title="Motion & keys"
            note="Things materialise: a fade, an 8px rise and a touch of blur, on a spring that never overshoots. Exits are quieter than entrances. Nothing loops, and anything opened from the keyboard appears instantly. Paper gets the flourishes: slips hang from their pins, tickets tear, polaroids develop."
          >
            <Specimen>
              <Label>Pin drop</Label>
              <PinDropDemo />
            </Specimen>
            <Specimen>
              <Label>Command palette</Label>
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2.5 border-b border-line px-3">
                  <Search size={16} aria-hidden className="text-muted" />
                  <span className="flex-1 py-2.5 text-sm">
                    hack<span className="ml-px inline-block h-4 w-px translate-y-[3px] bg-accent" />
                  </span>
                  <Kbd>Esc</Kbd>
                </div>
                <ul className="p-1 text-sm">
                  <li className="flex items-center gap-2.5 rounded-btn bg-sunken px-2 py-1.5">
                    <CalendarDays size={16} aria-hidden className="text-muted" />
                    <span className="flex-1 truncate">Techtonic &apos;26: 24-hour hackathon</span>
                    <span className="meta hidden text-muted sm:inline">Event · 21 Nov</span>
                    <CornerDownLeft size={14} aria-hidden className="text-muted" />
                  </li>
                  <li className="flex items-center gap-2.5 px-2 py-1.5">
                    <Users size={16} aria-hidden className="text-muted" />
                    <span className="flex-1 truncate">Need 2 more for SIH &apos;26</span>
                    <span className="meta hidden text-muted sm:inline">Team Finder</span>
                  </li>
                  <li className="flex items-center gap-2.5 px-2 py-1.5">
                    <Newspaper size={16} aria-hidden className="text-muted" />
                    <span className="flex-1 truncate">Hackathon teams are capped at four</span>
                    <span className="meta hidden text-muted sm:inline">Notice · 2h</span>
                  </li>
                </ul>
              </Card>
              <div className="mt-5">
                <Label>Shortcuts</Label>
                <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
                  <dt className="flex gap-1">
                    <ModKey />
                    <Kbd>K</Kbd>
                  </dt>
                  <dd>Search everything</dd>
                  <dt>
                    <Kbd>/</Kbd>
                  </dt>
                  <dd>Search, without the modifier</dd>
                  <dt>
                    <Kbd>N</Kbd>
                  </dt>
                  <dd>New post</dd>
                </dl>
              </div>
            </Specimen>
          </Section>
        </main>
      </div>
    </div>
  );
}
