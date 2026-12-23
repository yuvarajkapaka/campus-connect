"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Pin, X } from "lucide-react";
import { createPost, updatePost } from "@/lib/actions";
import type { PostCategory } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { Kbd } from "@/components/ui/kbd";
import { ModKey } from "@/components/ui/mod-key";
import { Modal } from "@/components/ui/modal";
import { useStore } from "./store";

const LIMIT = 280;

/** "Pin a notice", or fix one already up. Opens with N or the accent button; posts with ⌘↵. */
export function Composer() {
  const { user, composerOpen, setComposerOpen, editing, newFreshId } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<PostCategory>("general");
  const [pinned, setPinned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const over = body.length > LIMIT;

  // Editing starts from what is on the board. Going back to a new notice starts blank,
  // but closing and reopening an unfinished new one keeps the draft.
  useEffect(() => {
    setTitle(editing?.title ?? "");
    setBody(editing?.body ?? "");
    setCategory(editing?.category ?? "general");
    setError(null);
  }, [editing]);

  function close() {
    setComposerOpen(false);
    setError(null);
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (pending) return;
    if (body.trim().length === 0) {
      setError("A blank notice is just a pin. Write something first.");
      return;
    }
    if (over) return;

    startTransition(async () => {
      const result = editing
        ? await updatePost({ id: editing.id, title, body, category })
        : await createPost({ id: newFreshId(), title, body, category, pinned });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      close();
      if (editing) return;
      setTitle("");
      setBody("");
      setCategory("general");
      setPinned(false);
      if (pathname !== "/") router.push("/");
    });
  }

  return (
    <Modal open={composerOpen} onClose={close} label={editing ? "Edit notice" : "Pin a notice"}>
      <form
        onSubmit={submit}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
        }}
      >
        <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} size={24} />
            <p className="meta text-muted">
              <span className="text-ink">{user.name}</span> · {user.dept} · {user.year}
            </p>
          </div>
          <IconButton label="Close" onClick={close}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>

        <div className="grid gap-4 p-4">
          <Textarea
            data-autofocus
            label="What's the notice?"
            placeholder="e.g. Carpool to Secunderabad station, Friday 5 pm, three seats"
            rows={4}
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              setError(null);
            }}
            aside={`${body.length}/${LIMIT}`}
            error={
              over
                ? `That is ${body.length - LIMIT} over. Notices fit on an index card.`
                : (error ?? undefined)
            }
          />
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <Input
              label="Headline"
              aside="Optional"
              placeholder="Shown big, in serif"
              value={title}
              maxLength={70}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Select
              label="Goes under"
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
            >
              <option value="general">General</option>
              <option value="academics">Academics</option>
              <option value="clubs">Clubs</option>
              <option value="hostel">Hostel</option>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          {user.role === "admin" && !editing ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="size-4 accent-[var(--ink)]"
              />
              Pin to the top of the board
            </label>
          ) : null}
          <p className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
            <ModKey />
            <Kbd>↵</Kbd> to pin
          </p>
          <div className="ml-auto flex gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button variant="accent" type="submit" disabled={pending || over}>
              <Pin size={14} aria-hidden />
              {editing ? (pending ? "Saving" : "Save changes") : pending ? "Pinning" : "Pin it"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
