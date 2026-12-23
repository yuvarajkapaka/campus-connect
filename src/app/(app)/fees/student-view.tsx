"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CreditCard, Landmark, ReceiptText, Smartphone, TriangleAlert, X } from "lucide-react";
import { payFee } from "@/lib/academic-actions";
import type { FeeItem } from "@/lib/academic-types";
import { cn } from "@/lib/cn";
import { rupees } from "@/lib/format";
import { enter, pinDrop, spring, stagger } from "@/lib/motion";
import { CountUp, DrawnCheck } from "@/components/ui/motion-bits";
import { PageHeader } from "@/components/app/page-header";
import { Button, IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tag } from "@/components/ui/tag";

const METHODS = [
  { value: "UPI", label: "UPI", note: "GPay, PhonePe, Paytm", icon: Smartphone },
  { value: "Card", label: "Debit or credit card", note: "Visa, RuPay, Mastercard", icon: CreditCard },
  { value: "Net banking", label: "Net banking", note: "All major banks", icon: Landmark },
] as const;

const receiptHref = (no: string) => `/fees/receipt?no=${encodeURIComponent(no)}`;

function Checkout({ fee, onClose }: { fee: FeeItem | null; onClose: () => void }) {
  const router = useRouter();
  const [method, setMethod] = useState<string>("UPI");
  const [stage, setStage] = useState<"choose" | "processing" | "done">("choose");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  function close() {
    if (stage === "processing") return;
    onClose();
    if (stage === "done") router.refresh();
    // Reset after the exit animation so the dialog does not flash back to step one.
    window.setTimeout(() => {
      setStage("choose");
      setReceipt(null);
      setError(null);
    }, 200);
  }

  function pay() {
    if (!fee) return;
    setStage("processing");
    setError(null);
    start(async () => {
      // A short pause so it reads as a payment, not a toggle. Nothing is actually charged.
      const [result] = await Promise.all([payFee({ feeId: fee.id, method }), new Promise((r) => setTimeout(r, 900))]);
      if (!result.ok) {
        setError(result.error);
        setStage("choose");
        return;
      }
      setReceipt(result.receipt);
      setStage("done");
    });
  }

  return (
    <Modal open={fee !== null} onClose={close} label={fee ? `Pay ${fee.title}` : "Pay"}>
      {fee ? (
        <div>
          <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
            <p className="meta text-muted">Campus Connect · Accounts office</p>
            <IconButton label="Close" onClick={close} disabled={stage === "processing"}>
              <X size={16} aria-hidden />
            </IconButton>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {stage !== "done" ? (
              <motion.div key="pay" exit={{ opacity: 0, transition: { duration: 0.12 } }} className="p-4">
                <p className="text-sm text-muted">{fee.title}</p>
                <p className="mt-0.5 text-[34px] font-semibold leading-10 tabular-nums">{rupees(fee.amount)}</p>

                <fieldset className="mt-4" disabled={stage === "processing"}>
                  <legend className="mb-2 text-[13px] font-medium">Pay with</legend>
                  <div className="grid gap-2">
                    {METHODS.map((m) => (
                      <label
                        key={m.value}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-btn border px-3 py-2.5 transition-colors duration-150",
                          method === m.value ? "border-ink bg-sunken" : "border-line-strong hover:bg-sunken/60",
                        )}
                      >
                        <input
                          type="radio"
                          name="method"
                          value={m.value}
                          checked={method === m.value}
                          onChange={() => setMethod(m.value)}
                          className="size-4 accent-[var(--ink)]"
                          data-autofocus={method === m.value ? true : undefined}
                        />
                        <m.icon size={18} aria-hidden className="text-muted" />
                        <span className="flex-1">
                          <span className="block text-sm font-medium">{m.label}</span>
                          <span className="meta block text-muted">{m.note}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <p className="mt-4 flex items-start gap-2 rounded-btn border border-dashed border-line-strong px-3 py-2 text-xs text-muted">
                  <TriangleAlert size={14} aria-hidden className="mt-px shrink-0" />
                  Demo checkout. No payment gateway is called and no money moves; the fee is simply marked paid.
                </p>
                {error ? (
                  <p role="alert" className="mt-3 text-sm text-red-text">
                    {error}
                  </p>
                ) : null}

                <Button variant="accent" size="lg" className="mt-4 w-full" onClick={pay} disabled={stage === "processing"}>
                  {stage === "processing" ? "Processing payment…" : `Pay ${rupees(fee.amount)}`}
                </Button>
              </motion.div>
            ) : (
              <motion.div
                key="done"
                initial={pinDrop.initial}
                animate={pinDrop.animate}
                transition={pinDrop.transition}
                className="p-5 text-center"
                role="status"
              >
                <DrawnCheck size={40} className="mx-auto text-green-text" />
                <p className="mt-2 font-serif text-[26px] font-semibold leading-8">Paid. One less thing.</p>
                <p className="mt-1 text-sm text-muted">
                  {rupees(fee.amount)} for {fee.title.toLowerCase()} via {method}.
                </p>
                <p className="meta mt-3 inline-block rounded-btn border border-dashed border-line-strong px-2.5 py-1">
                  Receipt {receipt}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  <Button variant="ghost" onClick={close}>
                    Done
                  </Button>
                  {receipt ? (
                    <Link
                      href={receiptHref(receipt)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-btn bg-ink px-3 text-[13px] font-medium text-paper transition-colors duration-150 hover:bg-ink/85"
                    >
                      <ReceiptText size={14} aria-hidden />
                      View receipt
                    </Link>
                  ) : null}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : null}
    </Modal>
  );
}

/** One fee as a challan: amount and due date on the stub, details on the body. */
function Challan({ fee, onPay }: { fee: FeeItem; onPay: () => void }) {
  return (
    <article
      className={cn(
        "flex rounded-card border bg-surface",
        fee.overdue ? "border-red-text/40" : "border-line",
      )}
    >
      <div className="min-w-0 flex-1 px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {fee.paid ? (
            <Tag tone="green">
              <CircleCheck size={11} aria-hidden /> Paid
            </Tag>
          ) : fee.overdue ? (
            <Tag tone="neutral" className="border-red-text/40 bg-red-wash text-red-text">
              <TriangleAlert size={11} aria-hidden /> Overdue
            </Tag>
          ) : (
            <Tag tone="yellow">Due {fee.due}</Tag>
          )}
        </div>
        <h3 className="mt-1.5 font-serif text-[20px] font-semibold leading-6">{fee.title}</h3>
        <p className="meta mt-1 text-muted">
          {fee.paid
            ? `Paid ${fee.paid.on} · ${fee.paid.method} · ${fee.paid.receipt}`
            : fee.overdue
              ? `Was due ${fee.due} · late fee may apply`
              : `Due ${fee.due}`}
        </p>
      </div>
      <div className="flex w-[150px] shrink-0 flex-col items-end justify-center gap-2 border-l border-dashed border-line-strong px-4 py-3.5 sm:w-[180px]">
        <p className="text-[22px] font-semibold leading-7 tabular-nums">{rupees(fee.amount)}</p>
        {fee.paid ? (
          <Link
            href={receiptHref(fee.paid.receipt)}
            className="meta inline-flex items-center gap-1 rounded-btn text-muted underline-offset-2 transition-colors duration-150 hover:text-ink hover:underline"
          >
            <ReceiptText size={12} aria-hidden /> Receipt
          </Link>
        ) : (
          <Button size="sm" variant="accent" onClick={onPay}>
            Pay now
          </Button>
        )}
      </div>
    </article>
  );
}

export function StudentFees({ fees }: { fees: FeeItem[] }) {
  const [paying, setPaying] = useState<FeeItem | null>(null);
  // After the first paint a challan never "enters": once paid, the same slip glides down to the paid pile.
  const [settled, setSettled] = useState(false);
  useEffect(() => setSettled(true), []);
  const slip = (id: string, i: number) => ({
    layoutId: `fee-${id}`,
    initial: settled ? (false as const) : enter.initial,
    animate: enter.animate,
    transition: { ...spring, delay: stagger(i), layout: { ...spring, duration: 0.6 } },
  });

  const due = fees.filter((f) => !f.paid);
  const paid = fees.filter((f) => f.paid);
  const total = due.reduce((n, f) => n + f.amount, 0);
  const overdue = due.filter((f) => f.overdue);

  return (
    <>
      <PageHeader
        kicker={
          due.length
            ? `${due.length} to pay${overdue.length ? ` · ${overdue.length} overdue` : ""}`
            : "Nothing due"
        }
        title={<em>Fees</em>}
        note={overdue.length ? `${overdue[0].title.split(" ·")[0].toLowerCase()} is overdue!` : due.length ? undefined : "all clear"}
        action={
          <div className="text-right">
            <p className="meta text-muted">Total due</p>
            <p className={cn("text-[34px] font-semibold leading-9 tabular-nums", overdue.length > 0 && "text-red-text")}>
              <CountUp value={total} format={rupees} />
            </p>
          </div>
        }
      />

      {fees.length === 0 ? (
        <EmptyState illustration="board" title="No fees on record." line="Either the accounts office is behind, or you are on a full scholarship. Congratulations either way." />
      ) : (
        <>
          {due.length > 0 ? (
            <section aria-label="To pay">
              <h2 className="meta mb-2.5 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">To pay</h2>
              <ul className="flex flex-col gap-2.5">
                {due.map((f, i) => (
                  <motion.li key={f.id} {...slip(f.id, i)}>
                    <Challan fee={f} onPay={() => setPaying(f)} />
                  </motion.li>
                ))}
              </ul>
            </section>
          ) : (
            <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
              All paid up. The accounts office has nothing on you.
            </p>
          )}

          {paid.length > 0 ? (
            <section aria-label="Paid" className="mt-8">
              <h2 className="meta mb-2.5 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">Paid</h2>
              <ul className="flex flex-col gap-2.5">
                {paid.map((f, i) => (
                  <motion.li key={f.id} {...slip(f.id, due.length + i)}>
                    <Challan fee={f} onPay={() => {}} />
                  </motion.li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      <Checkout fee={paying} onClose={() => setPaying(null)} />
    </>
  );
}
