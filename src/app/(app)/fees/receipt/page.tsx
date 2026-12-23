import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { receiptFor } from "@/lib/academics";
import { requireUser } from "@/lib/auth";
import { rupees } from "@/lib/format";
import { rupeesInWords } from "@/lib/words";
import { EmptyState } from "@/components/ui/empty-state";
import { Wordmark } from "@/components/ui/wordmark";
import { PrintButton } from "./print-button";
import { PrintReveal } from "@/components/ui/motion-bits";

export const metadata = { title: "Receipt" };

export default async function ReceiptPage({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const user = await requireUser();
  const { no } = await searchParams;
  const receipt = no ? receiptFor(no, user) : null;

  const back = (
    <Link
      href="/fees"
      className="inline-flex items-center gap-1.5 rounded-btn text-sm text-muted transition-colors duration-150 hover:text-ink"
    >
      <ArrowLeft size={14} aria-hidden /> Back to fees
    </Link>
  );

  if (!receipt) {
    return (
      <>
        {back}
        <EmptyState
          className="mt-5"
          illustration="key"
          title="No such receipt."
          line="Either the number is wrong or it belongs to someone else's account."
        />
      </>
    );
  }

  const rows: [string, string][] = [
    ["Received from", receipt.student.name],
    ["Roll number", receipt.student.rollNo],
    ["Section", `${receipt.student.section} · ${receipt.student.dept}`],
    ["Towards", receipt.title],
    ["Paid by", receipt.method],
    ["Paid on", receipt.paidOn],
  ];

  return (
    <>
      <div className="mb-4 flex items-center justify-between print:hidden">
        {back}
        <PrintButton />
      </div>

      <PrintReveal className="mx-auto max-w-[560px]">
      <article className="print-area rounded-card border border-line bg-surface">
        <header className="flex items-start justify-between gap-4 border-b-[3px] border-double border-line-strong px-6 py-5">
          <div>
            <Wordmark href="/fees" className="-ml-2" />
            <p className="meta mt-1 text-muted">Accounts office</p>
          </div>
          <div className="text-right">
            <p className="meta text-muted">Receipt no.</p>
            <p className="font-mono text-sm font-medium">{receipt.receipt}</p>
          </div>
        </header>

        <div className="px-6 py-5">
          <h1 className="font-serif text-[30px] font-semibold leading-9">Fee receipt</h1>
          <p className="meta mt-1 inline-block rounded-[3px] border border-dashed border-red-text/50 px-1.5 py-0.5 text-red-text">
            Demo receipt · not a record of a real payment
          </p>

          <dl className="mt-5 divide-y divide-dashed divide-line-strong">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-2 text-sm">
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <footer className="border-t-[3px] border-double border-line-strong px-6 py-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="meta text-muted">Amount</p>
              <p className="text-[34px] font-semibold leading-10 tabular-nums">{rupees(receipt.amount)}</p>
            </div>
            <p className="font-hand text-[22px] -rotate-3 text-green-text">Received with thanks</p>
          </div>
          <p className="mt-2 text-sm text-muted">{rupeesInWords(receipt.amount)}.</p>
        </footer>
      </article>
      </PrintReveal>
    </>
  );
}
