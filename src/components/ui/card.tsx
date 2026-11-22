"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, Link2, MessageSquare, Pin, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { swap } from "@/lib/motion";
import { Avatar } from "./avatar";
import { Tag, type Tone } from "./tag";

/** The plain surface. 1px line, 6px corners, no shadow. */
export function Card({
  className,
  children,
  as: As = "div",
}: {
  className?: string;
  children: React.ReactNode;
  as?: "div" | "article" | "section" | "li";
}) {
  return (
    <As className={cn("rounded-card border border-line bg-surface", className)}>{children}</As>
  );
}

export type Post = {
  author: string;
  dept: string;
  year: string;
  time: string;
  club?: { name: string; tone: Tone };
  pinned?: boolean;
  title?: string;
  body: string;
  replies: number;
  saved?: boolean;
  /** Faculty and office notices are tagged so they stand out from student posts. */
  authorRole?: "student" | "faculty" | "admin";
};

const actionClass =
  "meta -mx-1.5 inline-flex h-7 items-center gap-1.5 rounded-btn px-1.5 transition-colors duration-150 hover:bg-sunken hover:text-ink";

/** Icon + label that cross-fades in place when its state flips. */
function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={id} {...swap} className="inline-flex items-center gap-1.5">
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/**
 * A notice in the feed.
 * Pass `saved` + `onToggleSave` to control saving from outside; without them the
 * card keeps its own state (used on the styleguide).
 */
export function PostCard({
  post,
  saved: savedProp,
  onToggleSave,
  repliesOpen,
  onToggleReplies,
  onMessage,
  children,
}: {
  post: Post;
  saved?: boolean;
  onToggleSave?: () => void;
  repliesOpen?: boolean;
  onToggleReplies?: () => void;
  /** Shown as "Message" for notices written by someone else. */
  onMessage?: () => void;
  /** The reply thread, rendered under the footer when open. */
  children?: React.ReactNode;
}) {
  const [localSaved, setLocalSaved] = useState(Boolean(post.saved));
  const [copied, setCopied] = useState(false);
  const saved = savedProp ?? localSaved;

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const replyLabel = (
    <>
      <MessageSquare size={14} aria-hidden />
      {post.replies}
      <span className="sr-only">{post.replies === 1 ? "reply" : "replies"}</span>
    </>
  );

  return (
    <Card as="article" className="p-4">
      {post.pinned ? (
        <p className="meta mb-3 flex items-center gap-1.5 border-b border-dashed border-line pb-2.5 text-accent-text">
          <Pin size={12} aria-hidden />
          Pinned to the top
        </p>
      ) : null}

      <header className="flex items-start gap-2.5">
        <Avatar name={post.author} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-medium leading-5">{post.author}</span>
            {post.authorRole === "faculty" ? <Tag tone="blue">Faculty</Tag> : null}
            {post.authorRole === "admin" ? <Tag tone="accent">Office</Tag> : null}
            {post.club ? <Tag tone={post.club.tone}>{post.club.name}</Tag> : null}
          </div>
          <p className="meta text-muted">
            {post.dept} <span aria-hidden>·</span> {post.year} <span aria-hidden>·</span>{" "}
            <time>{post.time}</time>
          </p>
        </div>
      </header>

      <div className="mt-3">
        {post.title ? (
          <h3 className="mb-1 font-serif text-[22px] font-semibold leading-[26px]">
            {post.title}
          </h3>
        ) : null}
        <p className="whitespace-pre-line text-[15px] leading-6 text-ink">{post.body}</p>
      </div>

      <footer className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
        {onToggleReplies ? (
          <button
            type="button"
            aria-expanded={repliesOpen}
            onClick={onToggleReplies}
            className={cn(actionClass, repliesOpen ? "text-ink" : "text-muted")}
          >
            {replyLabel}
          </button>
        ) : (
          <span className="meta inline-flex h-7 items-center gap-1.5 text-muted">{replyLabel}</span>
        )}
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => (onToggleSave ? onToggleSave() : setLocalSaved((s) => !s))}
          className={cn(actionClass, saved ? "text-accent-text" : "text-muted")}
        >
          <Swap id={saved ? "saved" : "save"}>
            <Bookmark size={14} aria-hidden fill={saved ? "currentColor" : "none"} />
            {saved ? "Saved" : "Save"}
          </Swap>
        </button>
        <button type="button" onClick={copyLink} className={cn(actionClass, "text-muted")}>
          <Swap id={copied ? "copied" : "copy"}>
            {copied ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}
            <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
          </Swap>
        </button>
        {onMessage ? (
          <button type="button" onClick={onMessage} className={cn(actionClass, "text-muted")}>
            <Send size={14} aria-hidden />
            Message
          </button>
        ) : null}
      </footer>

      {children}
    </Card>
  );
}
