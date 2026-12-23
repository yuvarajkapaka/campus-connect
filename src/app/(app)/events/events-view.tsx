"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { createEvent, setRsvp, takeDown } from "@/lib/actions";
import { swap } from "@/lib/motion";
import type { CampusEvent } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { useStore } from "@/components/app/store";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EventTicket } from "@/components/ui/event-ticket";
import { Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Pinned, Stamp } from "@/components/ui/motion-bits";
import { Tabs } from "@/components/ui/tabs";
import { TakeDown } from "@/components/ui/take-down";

type Filter = "all" | "today" | "week" | "going";

function Rsvp({ going, onToggle, title }: { going: boolean; onToggle: () => void; title: string }) {
  return (
    <button
      type="button"
      aria-pressed={going}
      aria-label={going ? `Going to ${title}. Click to cancel` : `RSVP to ${title}`}
      onClick={onToggle}
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-btn px-2.5 text-xs font-medium",
        "transition-[background-color,color,border-color,scale] duration-150 ease-out-quiet active:scale-[0.97]",
        going
          ? "border border-ink bg-ink text-paper hover:bg-ink/85"
          : "border border-line-strong bg-surface text-ink hover:bg-sunken",
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={going ? "y" : "n"} {...swap} className="inline-flex items-center gap-1">
          {going ? <Check size={13} aria-hidden /> : <Plus size={13} aria-hidden />}
          {going ? "Going" : "RSVP"}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function EventForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { newFreshId } = useStore();
  const [title, setTitle] = useState("");
  const [host, setHost] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("17:00");
  const [venue, setVenue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await createEvent({ id: newFreshId(), title, host, date, time, venue, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTitle("");
      setHost("");
      setDate("");
      setVenue("");
      setNote("");
      setError(null);
      onClose();
    });
  }

  return (
    <Modal open={open} onClose={onClose} label="Post an event">
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
          <p className="font-serif text-[22px] font-semibold">Print a ticket</p>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>
        <div className="grid gap-4 p-4">
          <Input
            data-autofocus
            label="What is happening?"
            placeholder="e.g. Open mic night at the amphitheatre"
            value={title}
            maxLength={70}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Input label="Starts at" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <Input
            label="Where"
            placeholder="e.g. Seminar Hall 2"
            value={venue}
            maxLength={32}
            onChange={(e) => setVenue(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Hosted by"
              aside="Optional"
              placeholder="Club or society"
              value={host}
              maxLength={24}
              onChange={(e) => setHost(e.target.value)}
            />
            <Input
              label="Small print"
              aside="Optional"
              placeholder="Free entry"
              value={note}
              maxLength={24}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-red-text">
              {error}
            </p>
          ) : null}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-4 py-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="accent" type="submit" disabled={pending}>
            {pending ? "Printing" : "Post event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function EventsView({ events, today }: { events: CampusEvent[]; today: string }) {
  const { user, freshId } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [rsvps, setRsvps] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();

  const isGoing = (e: CampusEvent) => rsvps[e.id] ?? e.mine;
  // The server count already includes me if `e.mine`; adjust only for unsynced toggles.
  const goingCount = (e: CampusEvent) => {
    const now = isGoing(e);
    return e.going + (now === e.mine ? 0 : now ? 1 : -1);
  };

  function toggle(e: CampusEvent) {
    const next = !isGoing(e);
    setRsvps((s) => ({ ...s, [e.id]: next }));
    startTransition(async () => {
      const result = await setRsvp(e.id, next);
      if (!result.ok) setRsvps((s) => ({ ...s, [e.id]: !next }));
    });
  }

  const mineCount = events.filter(isGoing).length;
  const shown = events.filter((e) =>
    filter === "all" ? true : filter === "going" ? isGoing(e) : e.when === filter,
  );
  const groups = [
    { when: "today", label: `Today · ${today}` },
    { when: "week", label: "This week" },
    { when: "later", label: "Later" },
  ] as const;

  const existing = new Set(events.map((e) => e.id));
  let n = 0; // running index across groups, for the stagger

  return (
    <>
      <PageHeader
        kicker={`${events.length} on the calendar · ${mineCount} you said yes to`}
        title={
          <>
            What&apos;s <em>on</em>
          </>
        }
        note={(() => {
          const n = events.filter((e) => e.when === "today").length;
          return n ? `${n} happening today` : undefined;
        })()}
        action={
          <Button variant="secondary" onClick={() => setFormOpen(true)}>
            <Plus size={14} aria-hidden />
            Post an event
          </Button>
        }
      />

      <Tabs
        id="events"
        label="Filter events"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: "all", label: "All" },
          { value: "today", label: "Today" },
          { value: "week", label: "This week" },
          { value: "going", label: "Going", count: mineCount },
        ]}
      />

      {shown.length === 0 ? (
        <EmptyState
          className="mt-5"
          illustration="board"
          title={filter === "going" ? "No plans yet." : "No events yet."}
          line={
            filter === "going"
              ? "Your calendar is as empty as the 8 am lecture hall."
              : "Suspiciously quiet campus."
          }
          action={
            filter === "going" ? undefined : (
              <Button variant="secondary" size="sm" onClick={() => setFormOpen(true)}>
                <Plus size={14} aria-hidden />
                Post an event
              </Button>
            )
          }
        />
      ) : (
        // Re-keyed per filter so each view staggers in fresh.
        <div key={filter} className="mt-5 flex flex-col gap-7">
          {groups.map((g) => {
            const list = shown.filter((e) => e.when === g.when);
            if (list.length === 0) return null;
            return (
              <section key={g.when} aria-label={g.label}>
                <h2 className="meta mb-2.5 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
                  {g.label}
                </h2>
                <ul className="flex flex-col gap-2.5">
                  <AnimatePresence mode="popLayout" custom={existing}>
                    {list.map((e) => {
                      return (
                        <Pinned key={e.id} id={e.id} index={n++} fresh={e.id === freshId}>
                          <EventTicket
                            event={{ ...e, going: goingCount(e) }}
                            action={
                              <span className="flex flex-wrap items-center gap-2">
                                {e.own || user.role === "admin" ? (
                                  <TakeDown what={e.title} onConfirm={() => takeDown("event", e.id)} />
                                ) : null}
                                <Rsvp going={isGoing(e)} title={e.title} onToggle={() => toggle(e)} />
                              </span>
                            }
                            stamp={<Stamp show={isGoing(e)}>Going</Stamp>}
                            torn={isGoing(e)}
                          />
                        </Pinned>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <EventForm open={formOpen} onClose={() => setFormOpen(false)} />
    </>
  );
}
