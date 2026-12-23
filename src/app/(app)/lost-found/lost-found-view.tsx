"use client";

import { useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Calculator,
  Camera,
  Check,
  GlassWater,
  Glasses,
  Headphones,
  IdCard,
  KeyRound,
  Package,
  Plus,
  Umbrella,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { createItem, pingItem, resolveItem, takeDown } from "@/lib/actions";
import { swap } from "@/lib/motion";
import { shrinkPhoto } from "@/lib/shrink-photo";
import type { ItemIcon, LostItem } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { useStore } from "@/components/app/store";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Pinned } from "@/components/ui/motion-bits";
import { Polaroid } from "@/components/ui/polaroid";
import { Tabs } from "@/components/ui/tabs";
import { TakeDown } from "@/components/ui/take-down";

type Filter = "all" | "lost" | "found";

const icons: Record<ItemIcon, LucideIcon> = {
  headphones: Headphones,
  calculator: Calculator,
  key: KeyRound,
  umbrella: Umbrella,
  bottle: GlassWater,
  card: IdCard,
  glasses: Glasses,
  book: BookOpen,
  other: Package,
};

const tilts = ["left", "right", "none", "right", "left", "none", "left", "right"] as const;

const smallButton =
  "meta inline-flex h-7 w-full items-center justify-center rounded-btn border transition-[background-color,color,border-color,scale] duration-150 ease-out-quiet active:scale-[0.97]";

function PingButton({ pinged, onPing, idle }: { pinged: boolean; onPing: () => void; idle: string }) {
  return (
    <button
      type="button"
      onClick={onPing}
      disabled={pinged}
      title={pinged ? "They have a chat message from you" : "Sends the poster a chat message"}
      className={cn(
        smallButton,
        pinged
          ? "border-green-text/40 bg-green-wash text-green-text"
          : "border-line-strong text-ink hover:bg-sunken",
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={pinged ? "y" : "n"} {...swap} className="inline-flex items-center gap-1">
          {pinged ? <Check size={12} aria-hidden /> : null}
          {pinged ? "Poster pinged" : idle}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

function ReportForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { newFreshId } = useStore();
  const [status, setStatus] = useState<"lost" | "found">("lost");
  const [caption, setCaption] = useState("");
  const [place, setPlace] = useState("");
  const [icon, setIcon] = useState<ItemIcon>("other");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still counts as a change
    if (!picked) return;
    try {
      setPhoto(await shrinkPhoto(picked));
      setError(null);
    } catch {
      setError("This browser cannot open that photo. A JPG or PNG will work.");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    startTransition(async () => {
      const result = await createItem({ id: newFreshId(), status, caption, place, icon, photo });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCaption("");
      setPlace("");
      setPhoto(null);
      setError(null);
      onClose();
    });
  }

  return (
    <Modal open={open} onClose={onClose} label="Report an item">
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
          <p className="font-serif text-[22px] font-semibold">Report an item</p>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>
        <div className="grid gap-4 p-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              data-autofocus
              label="I have"
              value={status}
              onChange={(e) => setStatus(e.target.value as "lost" | "found")}
            >
              <option value="lost">Lost something</option>
              <option value="found">Found something</option>
            </Select>
            <Select label="It is a" value={icon} onChange={(e) => setIcon(e.target.value as ItemIcon)}>
              <option value="other">Something else</option>
              <option value="headphones">Earphones</option>
              <option value="calculator">Calculator</option>
              <option value="key">Key</option>
              <option value="umbrella">Umbrella</option>
              <option value="bottle">Bottle</option>
              <option value="card">ID card</option>
              <option value="glasses">Spectacles</option>
              <option value="book">Book</option>
            </Select>
          </div>
          <Input
            label="Describe it"
            placeholder="e.g. Grey hoodie, coffee stain on the left sleeve"
            value={caption}
            maxLength={48}
            onChange={(e) => setCaption(e.target.value)}
          />
          <Input
            label={status === "lost" ? "Last seen near" : "Found near"}
            placeholder="e.g. LH-3, back row"
            value={place}
            maxLength={32}
            onChange={(e) => setPlace(e.target.value)}
          />
          <div className="flex items-center gap-3">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Your photo" className="size-16 rounded-[2px] border border-line object-cover" />
            ) : null}
            <input
              ref={file}
              type="file"
              accept="image/*"
              aria-label="Photo"
              tabIndex={-1}
              className="sr-only"
              onChange={pickPhoto}
            />
            <Button variant="secondary" onClick={() => file.current?.click()}>
              <Camera size={14} aria-hidden />
              {photo ? "Change photo" : "Add a photo"}
            </Button>
            {photo ? (
              <Button variant="ghost" onClick={() => setPhoto(null)}>
                Remove
              </Button>
            ) : (
              <p className="text-xs text-muted">Optional. Hide names and numbers on ID cards.</p>
            )}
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
            {pending ? "Pinning" : "Pin it up"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function LostFoundView({ items }: { items: LostItem[] }) {
  const { user, freshId } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [pings, setPings] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();

  const shown = filter === "all" ? items : items.filter((i) => i.status === filter);
  const lost = items.filter((i) => i.status === "lost").length;

  function ping(item: LostItem) {
    setPings((s) => ({ ...s, [item.id]: true }));
    startTransition(async () => {
      const result = await pingItem(item.id);
      if (!result.ok) setPings((s) => ({ ...s, [item.id]: false }));
    });
  }

  function resolve(item: LostItem) {
    startTransition(async () => {
      await resolveItem(item.id);
    });
  }

  return (
    <>
      <PageHeader
        kicker={`${lost} missing · ${items.length - lost} waiting to be claimed`}
        title={
          <>
            Lost &amp; <em>Found</em>
          </>
        }
        note={lost ? `${lost} still out there` : "everything's home"}
        action={
          <Button variant="secondary" onClick={() => setFormOpen(true)}>
            <Plus size={14} aria-hidden />
            Report an item
          </Button>
        }
      />

      <Tabs
        id="lost"
        label="Filter items"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: "all", label: "All", count: items.length },
          { value: "lost", label: "Lost", count: lost },
          { value: "found", label: "Found", count: items.length - lost },
        ]}
      />

      {shown.length === 0 ? (
        <EmptyState
          className="mt-5"
          illustration="key"
          title="Nothing lost."
          line="Either everyone is careful or nobody has checked their pockets."
          action={
            <Button variant="secondary" size="sm" onClick={() => setFormOpen(true)}>
              Report an item
            </Button>
          }
        />
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <AnimatePresence mode="popLayout" custom={new Set(items.map((x) => x.id))}>
            {shown.map((item, i) => {
              const Icon = icons[item.icon];
              return (
                <Pinned key={item.id} id={item.id} index={i} fresh={item.id === freshId} className="flex">
                  <Polaroid
                    className="w-full"
                    tilt={tilts[i % tilts.length]}
                    item={{ ...item, placeholder: <Icon size={44} aria-hidden /> }}
                    action={
                      item.own ? (
                        <button
                          type="button"
                          onClick={() => resolve(item)}
                          className={cn(smallButton, "border-line-strong text-ink hover:bg-sunken")}
                        >
                          {item.status === "lost" ? "Got it back" : "Returned it"}
                        </button>
                      ) : user.role === "admin" ? (
                        <TakeDown what={item.caption} onConfirm={() => takeDown("item", item.id)} />
                      ) : (
                        <PingButton
                          pinged={pings[item.id] ?? item.pinged}
                          onPing={() => ping(item)}
                          idle={item.status === "found" ? "That's mine" : "I've seen it"}
                        />
                      )
                    }
                  />
                </Pinned>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <ReportForm open={formOpen} onClose={() => setFormOpen(false)} />
    </>
  );
}
