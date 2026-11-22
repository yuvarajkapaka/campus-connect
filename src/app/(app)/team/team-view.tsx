"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { createRequest, setAsked } from "@/lib/actions";
import { enter, pinDrop, spring, stagger, swap } from "@/lib/motion";
import type { TeamCategory, TeamPost } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { useStore } from "@/components/app/store";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { StickyNote } from "@/components/ui/sticky-note";
import { Tabs } from "@/components/ui/tabs";

type Filter = "all" | TeamCategory;
const tilts = ["left", "right", "none", "right", "none", "left"] as const;

function JoinButton({ asked, onAsk, title }: { asked: boolean; onAsk: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onAsk}
      aria-pressed={asked}
      aria-label={asked ? `Asked to join ${title}. Click to withdraw` : `Ask to join ${title}`}
      title={asked ? "Withdraw" : "Sends the poster a chat message"}
      className={cn(
        "inline-flex h-7 shrink-0 items-center rounded-btn border px-2.5 text-xs font-medium text-ink",
        "transition-[background-color,border-color,scale] duration-150 ease-out-quiet active:scale-[0.97]",
        asked ? "border-ink/60 bg-ink/10" : "border-ink/30 hover:bg-ink/8",
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={asked ? "y" : "n"} {...swap} className="inline-flex items-center gap-1">
          {asked ? <Check size={13} aria-hidden /> : null}
          {asked ? "Asked" : "I'm in"}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function RequestForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { newFreshId } = useStore();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [skills, setSkills] = useState("");
  const [spots, setSpots] = useState("2");
  const [category, setCategory] = useState<TeamCategory>("projects");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await createRequest({
        id: newFreshId(),
        title,
        body,
        skills,
        spots: Number(spots),
        category,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTitle("");
      setBody("");
      setSkills("");
      setError(null);
      onClose();
    });
  }

  return (
    <Modal open={open} onClose={onClose} label="Post a team request">
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
          <p className="font-serif text-[22px] font-semibold">Stick up a request</p>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>
        <div className="grid gap-4 p-4">
          <Input
            data-autofocus
            label="Who are you looking for?"
            placeholder="e.g. Backend person for Techtonic"
            value={title}
            maxLength={48}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="The pitch"
            placeholder="What you are building, what is done, what is missing"
            value={body}
            maxLength={220}
            onChange={(e) => setBody(e.target.value)}
          />
          <Input
            label="Skills needed"
            aside="Comma separated, up to 4"
            placeholder="Figma, React, Public speaking"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Open spots"
              type="number"
              min={1}
              max={10}
              value={spots}
              onChange={(e) => setSpots(e.target.value)}
            />
            <Select
              label="Kind"
              value={category}
              onChange={(e) => setCategory(e.target.value as TeamCategory)}
            >
              <option value="hackathons">Hackathon</option>
              <option value="projects">Project</option>
              <option value="arts">Music and arts</option>
            </Select>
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
            {pending ? "Sticking" : "Stick it up"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function TeamView({ requests }: { requests: TeamPost[] }) {
  const { freshId } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [asks, setAsks] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();

  const isAsked = (r: TeamPost) => asks[r.id] ?? r.asked;
  const shown = filter === "all" ? requests : requests.filter((r) => r.category === filter);

  function toggle(r: TeamPost) {
    const next = !isAsked(r);
    setAsks((s) => ({ ...s, [r.id]: next }));
    startTransition(async () => {
      const result = await setAsked(r.id, next);
      if (!result.ok) setAsks((s) => ({ ...s, [r.id]: !next }));
    });
  }

  return (
    <>
      <PageHeader
        kicker={`${requests.length} ${requests.length === 1 ? "request" : "requests"} on the wall`}
        title={
          <>
            Team <em>Finder</em>
          </>
        }
        action={
          <Button variant="secondary" onClick={() => setFormOpen(true)}>
            <Plus size={14} aria-hidden />
            Post a request
          </Button>
        }
      />

      <Tabs
        id="team"
        label="Filter requests"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: "all", label: "All" },
          { value: "hackathons", label: "Hackathons" },
          { value: "projects", label: "Projects" },
          { value: "arts", label: "Music & arts" },
        ]}
      />

      {shown.length === 0 ? (
        <EmptyState
          className="mt-5"
          illustration="board"
          title="Nobody is recruiting."
          line="Everyone already has a team, apparently. Suspicious."
          action={
            <Button variant="secondary" size="sm" onClick={() => setFormOpen(true)}>
              <Plus size={14} aria-hidden />
              Post a request
            </Button>
          }
        />
      ) : (
        <ul className="mt-7 grid gap-x-5 gap-y-7 sm:grid-cols-2">
          <AnimatePresence mode="popLayout" initial>
            {shown.map((r, i) => {
              const fresh = r.id === freshId;
              return (
                <motion.li
                  key={r.id}
                  layout="position"
                  className="flex"
                  initial={fresh ? pinDrop.initial : enter.initial}
                  animate={fresh ? pinDrop.animate : enter.animate}
                  exit={enter.exit}
                  transition={
                    fresh
                      ? { ...pinDrop.transition, layout: spring }
                      : { ...spring, delay: stagger(i), layout: spring }
                  }
                >
                  <StickyNote
                    className="w-full"
                    request={r}
                    paper={r.paper}
                    tilt={tilts[i % tilts.length]}
                    action={
                      r.own ? (
                        <span className="meta shrink-0 text-ink/70">Your note</span>
                      ) : (
                        <JoinButton asked={isAsked(r)} title={r.title} onAsk={() => toggle(r)} />
                      )
                    }
                  />
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <RequestForm open={formOpen} onClose={() => setFormOpen(false)} />
    </>
  );
}
