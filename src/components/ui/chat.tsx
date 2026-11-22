"use client";

import { useState } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Flat bubbles. Mine: ink. Theirs: sunken paper.
 * `tail` squares off one corner on the last bubble of a run.
 */
export function ChatBubble({
  from,
  tail,
  children,
}: {
  from: "me" | "them";
  tail?: boolean;
  children: React.ReactNode;
}) {
  const mine = from === "me";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <p
        className={cn(
          "max-w-[78%] rounded-bubble px-3 py-1.5 text-sm leading-[22px]",
          mine ? "bg-ink text-paper" : "bg-sunken text-ink",
          tail && (mine ? "rounded-br-[3px]" : "rounded-bl-[3px]"),
        )}
      >
        {children}
      </p>
    </div>
  );
}

/** Timestamp / read receipt under a run of bubbles. */
export function ChatMeta({ from, children }: { from: "me" | "them"; children: React.ReactNode }) {
  return (
    <p className={cn("meta px-1 text-[10px] text-muted", from === "me" ? "text-right" : "text-left")}>
      {children}
    </p>
  );
}

export function ChatDay({ children }: { children: React.ReactNode }) {
  return (
    <p className="meta flex items-center gap-3 py-1 text-[10px] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
      {children}
    </p>
  );
}

export function ChatComposer({
  placeholder = "Message",
  onSend,
}: {
  placeholder?: string;
  onSend?: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const ready = text.trim().length > 0;

  return (
    <form
      className="flex items-end gap-1 rounded-card border border-line-strong bg-surface p-1 transition-colors duration-150 focus-within:border-ink"
      aria-label="Write a message"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        onSend?.(text.trim());
        setText("");
      }}
    >
      <button
        type="button"
        aria-label="Attach a file"
        className="inline-flex size-8 items-center justify-center rounded-btn text-muted transition-colors duration-150 hover:bg-sunken hover:text-ink"
      >
        <Paperclip size={16} aria-hidden />
      </button>
      <input
        aria-label="Message"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm text-ink placeholder:text-muted/80 focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Send"
        aria-disabled={!ready}
        className={cn(
          "inline-flex size-8 items-center justify-center rounded-btn transition-[background-color,color,scale] duration-150 ease-out-quiet active:scale-[0.94]",
          ready ? "bg-accent text-on-accent hover:bg-accent/88" : "bg-sunken text-muted",
        )}
      >
        <ArrowUp size={16} aria-hidden />
      </button>
    </form>
  );
}
