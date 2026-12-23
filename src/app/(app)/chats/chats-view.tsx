"use client";

import { firstName } from "@/lib/names";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";
import { markRead, sendMessage } from "@/lib/actions";
import { spring, springFast } from "@/lib/motion";
import type { ConversationLite, Msg } from "@/lib/types";
import { PageHeader } from "@/components/app/page-header";
import { Avatar } from "@/components/ui/avatar";
import { ChatBubble, ChatComposer, ChatMeta } from "@/components/ui/chat";
import { EmptyState } from "@/components/ui/empty-state";
import { Count } from "@/components/ui/tag";

const POLL_MS = 3000;

function Thread({ convo, initial }: { convo: ConversationLite; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cursor = useRef(initial.length ? initial[initial.length - 1].at : 0);

  // Stay pinned to the newest message, without animating the jump.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // Opening a thread marks it read.
  useEffect(() => {
    if (convo.unread > 0) markRead(convo.id);
  }, [convo.id, convo.unread]);

  // Poll for the other person's new messages while the tab is visible.
  useEffect(() => {
    let stopped = false;
    async function poll() {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/chats/${convo.id}?after=${cursor.current}`, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const { messages: incoming } = (await res.json()) as { messages: Msg[] };
        if (incoming.length === 0) return;
        cursor.current = Math.max(cursor.current, incoming[incoming.length - 1].at);
        setMessages((list) => {
          const known = new Set(list.map((m) => m.id));
          return [...list, ...incoming.filter((m) => !known.has(m.id)).map((m) => ({ ...m, fresh: true }))];
        });
        markRead(convo.id);
      } catch {
        // Offline for a moment. The next tick tries again.
      }
    }
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [convo.id]);

  async function send(text: string) {
    const tempId = `temp-${crypto.randomUUID()}`;
    setError(null);
    setMessages((list) => [
      ...list,
      { id: tempId, from: "me", text, time: "Sending", at: Date.now(), fresh: true },
    ]);
    const result = await sendMessage(convo.id, text);
    if (!result.ok) {
      setMessages((list) => list.filter((m) => m.id !== tempId));
      setError(`${result.error} Your message was not sent.`);
      return;
    }
    // Keep the temp id as the React key so the bubble does not re-animate.
    setMessages((list) =>
      list.map((m) => (m.id === tempId ? { ...result.message, id: tempId, fresh: true } : m)),
    );
  }

  return (
    <section aria-label={`Chat with ${convo.name}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
        <Link
          href="/chats"
          aria-label="Back to chats"
          className="inline-flex size-8 items-center justify-center rounded-btn text-ink transition-colors duration-150 hover:bg-sunken md:hidden"
        >
          <ArrowLeft size={16} aria-hidden />
        </Link>
        <Avatar name={convo.name} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-5">{convo.name}</p>
          <p className="meta truncate text-muted">{convo.meta}</p>
        </div>
      </header>

      <div
        ref={scroller}
        role="log"
        aria-label="Messages"
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <p className="m-auto max-w-[30ch] text-center text-sm text-muted">
            No messages yet. Say hello to {firstName(convo.name)}; the first one is the hardest.
          </p>
        ) : null}
        {messages.map((m, i) => {
          const next = messages[i + 1];
          const endOfRun = !next || next.from !== m.from;
          return (
            <motion.div
              key={m.id}
              // Only messages that arrive while you watch animate. Opening a chat is instant.
              initial={m.fresh ? { opacity: 0, y: 10, scale: 0.97 } : false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...spring, duration: 0.3 }}
              style={{ transformOrigin: m.from === "me" ? "100% 100%" : "0% 100%" }}
              className="flex flex-col gap-1"
            >
              <ChatBubble from={m.from} tail={endOfRun}>
                {m.text}
              </ChatBubble>
              {endOfRun ? (
                <div className="mb-1.5">
                  <ChatMeta from={m.from}>{m.time}</ChatMeta>
                </div>
              ) : null}
            </motion.div>
          );
        })}
      </div>

      <div className="border-t border-line p-3">
        {error ? (
          <p role="alert" className="mb-2 text-xs text-red-text">
            {error}
          </p>
        ) : null}
        <ChatComposer placeholder={`Message ${firstName(convo.name)}`} onSend={send} />
      </div>
    </section>
  );
}

export function ChatsView({
  conversations,
  activeId,
  threadOpen,
  messages,
}: {
  conversations: ConversationLite[];
  activeId: string | null;
  /** On phones the list and the thread are separate screens. */
  threadOpen: boolean;
  messages: Msg[];
}) {
  const router = useRouter();
  const active = conversations.find((c) => c.id === activeId);
  const unread = conversations.reduce((n, c) => n + c.unread, 0);

  // Keep the list (previews, unread counts) reasonably current.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [router]);

  return (
    <>
      <PageHeader
        kicker={unread > 0 ? `${unread} unread` : "All caught up"}
        title={<em>Chats</em>}
      />

      {conversations.length === 0 ? (
        <EmptyState
          illustration="chat"
          title="No chats yet."
          line="Message someone from a notice, or say “I'm in” on a team request, and it shows up here."
        />
      ) : (
        <div className="flex h-[calc(100dvh-230px)] min-h-[420px] overflow-hidden rounded-card border border-line bg-surface md:h-[calc(100dvh-190px)]">
          <ul
            aria-label="Conversations"
            className={cn(
              "w-full shrink-0 overflow-y-auto border-line md:block md:w-[280px] md:border-r",
              threadOpen && "hidden",
            )}
          >
            {conversations.map((c) => {
              const on = c.id === activeId;
              return (
                <li key={c.id} className="border-b border-line last:border-b-0">
                  <Link
                    href={`/chats?c=${c.id}`}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 px-3 py-3 text-left transition-colors duration-150",
                      !on && "hover:bg-sunken/60",
                    )}
                  >
                    {on ? (
                      <motion.span
                        layoutId="chat-marker"
                        transition={springFast}
                        className="absolute inset-0 hidden bg-sunken md:block"
                      >
                        <span className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-accent" />
                      </motion.span>
                    ) : null}
                    <Avatar name={c.name} className="relative" />
                    <span className="relative min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>
                          {c.name}
                        </span>
                        <span className="meta shrink-0 text-[10px] text-muted">{c.lastTime}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[13px]", c.unread ? "text-ink" : "text-muted")}>
                          {c.lastText === null
                            ? "No messages yet"
                            : `${c.lastMine ? "You: " : ""}${c.lastText}`}
                        </span>
                        {c.unread ? <Count>{c.unread}</Count> : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className={cn("min-w-0 flex-1 md:flex", threadOpen ? "flex" : "hidden")}>
            {active ? <Thread key={active.id} convo={active} initial={messages} /> : null}
          </div>
        </div>
      )}
    </>
  );
}
