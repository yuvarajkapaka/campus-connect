"use client";

import { firstName } from "@/lib/names";
import { useEffect, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Pin } from "lucide-react";
import { cn } from "@/lib/cn";
import { addReply, getReplies, setSaved, startChat } from "@/lib/actions";
import { enter, pinDrop, spring, stagger } from "@/lib/motion";
import type { FeedPost, PostCategory, Reply } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { useStore } from "@/components/app/store";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PostCard } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Kbd } from "@/components/ui/kbd";
import { Tabs } from "@/components/ui/tabs";

type Filter = "all" | "saved" | PostCategory;

/** The reply thread under a notice. Loads when opened. */
function Replies({ postId }: { postId: string }) {
  const { user } = useStore();
  const [replies, setReplies] = useState<Reply[] | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let stale = false;
    getReplies(postId).then((list) => {
      if (!stale) setReplies(list);
    });
    return () => {
      stale = true;
    };
  }, [postId]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || pending) return;
    startTransition(async () => {
      const result = await addReply(postId, body);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDraft("");
      setError(null);
      setReplies(await getReplies(postId));
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, duration: 0.3 }}
      className="mt-3 border-t border-dashed border-line pt-3"
    >
      {replies === null ? (
        <div role="status" aria-label="Loading replies" className="flex flex-col gap-3 py-1">
          <span className="skeleton block h-3 w-2/3" />
          <span className="skeleton block h-3 w-1/2" />
        </div>
      ) : replies.length === 0 ? (
        <p className="py-1 text-sm text-muted">No replies yet. Somebody has to go first.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {replies.map((r) => (
            <li key={r.id} className="flex gap-2.5">
              <Avatar name={r.author} size={24} />
              <div className="min-w-0 flex-1">
                <p className="meta text-muted">
                  <span className="text-ink">{r.author}</span> <span aria-hidden>·</span> {r.dept}{" "}
                  <span aria-hidden>·</span> {r.time}
                </p>
                <p className="whitespace-pre-line text-sm leading-[22px]">{r.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-3 flex items-center gap-2">
        <Avatar name={user.name} size={24} />
        <div className="flex h-9 min-w-0 flex-1 items-center rounded-btn border border-line-strong bg-surface pl-2.5 pr-1 transition-colors duration-150 focus-within:border-ink">
          <input
            aria-label="Write a reply"
            placeholder="Write a reply"
            value={draft}
            maxLength={280}
            onChange={(e) => setDraft(e.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted/80 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send reply"
            disabled={pending}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-btn transition-[background-color,color,scale] duration-150 ease-out-quiet active:scale-[0.94]",
              draft.trim() ? "bg-ink text-paper" : "text-muted",
            )}
          >
            <ArrowUp size={15} aria-hidden />
          </button>
        </div>
      </form>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-red-text">
          {error}
        </p>
      ) : null}
    </motion.div>
  );
}

export function BoardView({ posts, today }: { posts: FeedPost[]; today: string }) {
  const { user, freshId, setComposerOpen } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  // What the user has toggled since the page loaded; the server value is the fallback.
  const [saves, setSaves] = useState<Record<string, boolean>>({});
  const [, startTransition] = useTransition();

  const isSaved = (p: FeedPost) => saves[p.id] ?? p.saved;
  const feed = posts.filter((p) =>
    filter === "all" ? true : filter === "saved" ? isSaved(p) : p.category === filter,
  );
  const savedCount = posts.filter(isSaved).length;

  function toggleSave(p: FeedPost) {
    const next = !isSaved(p);
    setSaves((s) => ({ ...s, [p.id]: next }));
    startTransition(async () => {
      const result = await setSaved(p.id, next);
      if (!result.ok) setSaves((s) => ({ ...s, [p.id]: !next }));
    });
  }

  return (
    <>
      <PageHeader
        kicker={`${today} · ${posts.length} ${posts.length === 1 ? "notice" : "notices"} up`}
        title={
          <>
            The <em>Board</em>
          </>
        }
      />

      <button
        type="button"
        onClick={() => setComposerOpen(true)}
        className="group mb-5 flex w-full items-center gap-3 rounded-card border border-line bg-surface px-3 py-2.5 text-left transition-colors duration-150 hover:border-line-strong"
      >
        <Avatar name={user.name} />
        <span className="min-w-0 flex-1 truncate text-sm text-muted transition-colors duration-150 group-hover:text-ink">
          {user.role === "admin" ? "Something for the whole campus?" : `Got something for the board, ${firstName(user.name)}?`}
        </span>
        <span className="hidden sm:flex">
          <Kbd>N</Kbd>
        </span>
        <span className="inline-flex h-8 items-center gap-1.5 rounded-btn bg-accent px-3 text-[13px] font-medium text-on-accent">
          <Pin size={14} aria-hidden />
          Pin
        </span>
      </button>

      <Tabs
        id="board"
        label="Filter notices"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: "all", label: "Everything" },
          { value: "academics", label: "Academics" },
          { value: "clubs", label: "Clubs" },
          { value: "hostel", label: "Hostel" },
          { value: "general", label: "General" },
          { value: "saved", label: "Saved", count: savedCount },
        ]}
      />

      {feed.length === 0 ? (
        <EmptyState
          className="mt-5"
          illustration="board"
          title={filter === "saved" ? "Nothing saved yet." : "Nothing pinned here."}
          line={
            filter === "saved"
              ? "Save a notice and it waits here for when you need it."
              : "This corner of the board is bare. Be the first to ruin that."
          }
          action={
            filter === "saved" ? undefined : (
              <Button variant="secondary" size="sm" onClick={() => setComposerOpen(true)}>
                <Pin size={14} aria-hidden />
                Pin a notice
              </Button>
            )
          }
        />
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          <AnimatePresence mode="popLayout" initial>
            {feed.map((post, i) => {
              const fresh = post.id === freshId;
              const open = openId === post.id;
              return (
                <motion.li
                  key={post.id}
                  layout="position"
                  initial={fresh ? pinDrop.initial : enter.initial}
                  animate={fresh ? pinDrop.animate : enter.animate}
                  exit={enter.exit}
                  transition={
                    fresh
                      ? { ...pinDrop.transition, layout: spring }
                      : { ...spring, delay: stagger(i), layout: spring }
                  }
                >
                  <PostCard
                    post={post}
                    saved={isSaved(post)}
                    onToggleSave={() => toggleSave(post)}
                    repliesOpen={open}
                    onToggleReplies={() => setOpenId(open ? null : post.id)}
                    onMessage={post.mine ? undefined : () => startChat(post.authorId)}
                  >
                    {open ? <Replies postId={post.id} /> : null}
                  </PostCard>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
}
