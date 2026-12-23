"use client";

import { useState, useTransition } from "react";
import { Plus, TriangleAlert, X } from "lucide-react";
import { raiseFee } from "@/lib/academic-actions";
import type { FeeOverview } from "@/lib/academic-types";
import { istDate, rupees } from "@/lib/format";
import { PageHeader } from "@/components/app/page-header";
import { Button, IconButton } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Tag } from "@/components/ui/tag";
import { CountUp, MeterFill } from "@/components/ui/motion-bits";
import { cn } from "@/lib/cn";

function RaiseFee({ open, onClose, sections }: { open: boolean; onClose: () => void; sections: string[] }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [section, setSection] = useState(sections[0] ?? "all");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await raiseFee({ title, amount: Number(amount), due, section });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setTitle("");
      setAmount("");
      setDue("");
      setError(null);
      onClose();
    });
  }

  return (
    <Modal open={open} onClose={onClose} label="Raise a fee">
      <form onSubmit={submit}>
        <div className="flex items-center justify-between border-b border-line py-2 pl-4 pr-2">
          <p className="font-serif text-[22px] font-semibold">Raise a fee</p>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>
        <div className="grid gap-4 p-4">
          <Input
            data-autofocus
            label="What is it for?"
            placeholder="e.g. Industrial visit · Bengaluru"
            value={title}
            maxLength={60}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Amount (₹)"
              inputMode="numeric"
              placeholder="2500"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            />
            <Input label="Due on" type="date" min={istDate(Date.now())} value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
          <Select label="Charge to" value={section} onChange={(e) => setSection(e.target.value)}>
            {sections.map((s) => (
              <option key={s} value={s}>
                Section {s}
              </option>
            ))}
            <option value="all">Every student with a section</option>
          </Select>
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
            {pending ? "Raising" : "Raise fee"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function AdminFees({ overview, sections }: { overview: FeeOverview; sections: string[] }) {
  const [open, setOpen] = useState(false);
  const expected = overview.collected + overview.outstanding;

  return (
    <>
      <PageHeader
        kicker="Office · accounts"
        title={
          <>
            Fee <em>collection</em>
          </>
        }
        action={
          <Button variant="secondary" onClick={() => setOpen(true)}>
            <Plus size={14} aria-hidden />
            Raise a fee
          </Button>
        }
      />

      <section aria-label="Collection so far" className="rounded-card border border-line bg-surface px-5 py-5">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <p className="text-[13px] text-muted">Collected this term</p>
            <p className="mt-0.5 text-[44px] font-semibold leading-[48px] tracking-[-0.02em]">
              <CountUp value={overview.collected} format={rupees} />
            </p>
          </div>
          <dl className="flex gap-8 pb-1.5">
            <div>
              <dt className="meta text-muted">Outstanding</dt>
              <dd className="text-[20px] font-semibold tabular-nums">
                <CountUp value={overview.outstanding} format={rupees} delay={0.05} />
              </dd>
            </div>
            <div>
              <dt className="meta text-muted">Overdue</dt>
              <dd className={cn("text-[20px] font-semibold", overview.overdueStudents > 0 && "text-red-text")}>
                <CountUp value={overview.overdueStudents} delay={0.1} />
                <span className="meta ml-1.5 text-muted">of {overview.defaulters.length} who owe</span>
              </dd>
            </div>
          </dl>
        </div>
        <div
          role="progressbar"
          aria-label="Share of expected fees collected"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(expected ? (overview.collected / expected) * 100 : 0)}
          className="relative mt-4 h-3 rounded-full bg-sunken"
        >
          <MeterFill value={expected ? (overview.collected / expected) * 100 : 0} color="var(--accent)" delay={0.15} />
        </div>
        <p className="meta mt-2 text-muted">
          {Math.round(expected ? (overview.collected / expected) * 100 : 0)}% of {rupees(expected)} expected
        </p>
      </section>

      <h2 className="meta mb-2.5 mt-8 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
        By fee
      </h2>
      <div className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[620px] text-left text-sm">
          <caption className="sr-only">Collection by fee</caption>
          <thead className="meta text-muted">
            <tr className="border-b border-line">
              <th scope="col" className="px-4 py-2.5 font-normal">Fee</th>
              <th scope="col" className="px-4 py-2.5 font-normal">Due</th>
              <th scope="col" className="w-[220px] px-4 py-2.5 font-normal">Collected</th>
              <th scope="col" className="px-4 py-2.5 text-right font-normal">Paid</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {overview.heads.map((h) => {
              const p = h.expected ? (h.collected / h.expected) * 100 : 0;
              return (
                <tr key={h.title}>
                  <th scope="row" className="px-4 py-3 font-medium">{h.title}</th>
                  <td className="meta px-4 py-3 text-muted">{h.due}</td>
                  <td className="px-4 py-3">
                    <div
                      role="progressbar"
                      aria-label={`${h.title} collected`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(p)}
                      className="relative h-1.5 rounded-full bg-sunken"
                    >
                      <MeterFill value={p} color="color-mix(in srgb, var(--ink) 75%, transparent)" delay={0.25} />
                    </div>
                    <p className="meta mt-1 text-muted">
                      {rupees(h.collected)} of {rupees(h.expected)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {h.payers}/{h.total}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="meta mb-2.5 mt-8 flex items-center gap-3 text-muted after:h-px after:flex-1 after:bg-line">
        Dues by student · {overview.defaulters.length}
      </h2>
      {overview.defaulters.length === 0 ? (
        <p className="rounded-card border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
          Everyone has paid everything. Frame this screen.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line bg-surface">
          <table className="w-full min-w-[520px] text-left text-sm">
            <caption className="sr-only">Students with fees due</caption>
            <thead className="meta text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="px-4 py-2.5 font-normal">Student</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Section</th>
                <th scope="col" className="px-4 py-2.5 font-normal">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right font-normal">Owes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {overview.defaulters.map((d) => (
                <tr key={d.id}>
                  <th scope="row" className="px-4 py-3 font-normal">
                    <span className="meta block text-muted">{d.rollNo}</span>
                    <span className="font-medium">{d.name}</span>
                  </th>
                  <td className="meta px-4 py-3 text-muted">{d.section}</td>
                  <td className="px-4 py-3">
                    {d.overdue ? (
                      <Tag tone="neutral" className="border-red-text/40 bg-red-wash text-red-text">
                        <TriangleAlert size={11} aria-hidden /> Overdue
                      </Tag>
                    ) : (
                      <Tag tone="yellow">Not yet due</Tag>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">{rupees(d.owed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <RaiseFee open={open} onClose={() => setOpen(false)} sections={sections} />
    </>
  );
}
