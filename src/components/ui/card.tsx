"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Check, Link2, MessageSquare, Pin, Send } from "lucide-react";
import { cn } from "@/lib/cn";
import { swap } from "@/lib/motion";
import { Avatar } from "./avatar";
import { PinHead, Roll } from "./motion-bits";
import { Tag, type Tone } from "./tag";

/** The plain surface. 1px line, 6px corners, no shadow. */
export function Card({
  className,
  children,
  style,
  as: As = "div",
}: {
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  as?: "div" | "article" | "section" | "li";
}) {
  return (
    <As style={style} className={cn("rounded-card border border-line bg-surface", className)}>{children}</As>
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
  edited?: boolean;
};

const actionClass =
  "meta -mx-1.5 inline-flex h-7 items-center gap-1.5 rounded-btn px-1.5 transition-colors duration-150 hover:bg-sunken hover:text-ink";

/** Where the pin sits along the top edge. */
const pinAt = { left: "18%", center: "50%", right: "82%" };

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
  link,
  manage,
  className,
  pin = "center",
  children,
}: {
  post: Post;
  /** Where the pin went in. Varied along the board so it does not look stamped out. */
  pin?: "left" | "center" | "right";
  saved?: boolean;
  onToggleSave?: () => void;
  repliesOpen?: boolean;
  onToggleReplies?: () => void;
  /** Shown as "Message" for notices written by someone else. */
  onMessage?: () => void;
  /** Path to this notice, for "Copy link". Defaults to the current page. */
  link?: string;
  /** Edit and take-down controls, for people allowed to use them. */
  manage?: React.ReactNode;
  /** The reply thread, rendered under the footer when open. */
  children?: React.ReactNode;
  className?: string;
}) {
  const [localSaved, setLocalSaved] = useState(Boolean(post.saved));
  const [copied, setCopied] = useState(false);
  const saved = savedProp ?? localSaved;

  function copyLink() {
    navigator.clipboard?.writeText(link ? new URL(link, window.location.origin).href : window.location.href).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  const replyLabel = (
    <>
      <MessageSquare size={14} aria-hidden />
      <Roll value={post.replies} />
      <span className="sr-only">{post.replies === 1 ? "reply" : "replies"}</span>
    </>
  );

  return (
    <Card
      as="article"
      // Hung from its pin: under the cursor the slip swings straight about that point.
      style={{ transformOrigin: `${pinAt[pin]} 0` }}
      className={cn(
        "relative transition-[border-color,rotate] duration-500 ease-out-quiet hover:rotate-0",
        post.pinned ? "border-l-[3px] border-l-accent px-5 pb-4 pt-5" : "p-4 pt-5 hover:border-line-strong",
        className,
      )}
    >
      {/* The pin holding the slip to the board. */}
      <span className="absolute -top-[7px] flex -translate-x-1/2" style={{ left: pinAt[pin] }}>
        <PinHead />
      </span>
      {post.pinned ? (
        <p className="meta mb-3 flex items-center gap-1.5 text-accent-text">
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
            {post.edited ? " · edited" : null}
          </p>
        </div>
      </header>

      <div className="mt-3">
        {post.title ? (
          <h3
            className={cn(
              "mb-1 font-serif font-semibold",
              post.pinned ? "text-[30px] leading-[34px] tracking-[-0.01em]" : "text-[22px] leading-[26px]",
            )}
          >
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
        {manage}
      </footer>

      {children}
    </Card>
  );
}
