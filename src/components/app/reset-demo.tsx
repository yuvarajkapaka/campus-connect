"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { RotateCcw } from "lucide-react";
import { resetDemoData } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

function Confirm() {
  const { pending } = useFormStatus();
  return (
    <Button variant="accent" type="submit" disabled={pending}>
      {pending ? "Resetting…" : "Reset everything"}
    </Button>
  );
}

/** Office-only control for the portfolio demo: puts the campus back to its seeded state. */
export function ResetDemo({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          "meta inline-flex items-center gap-1.5 rounded-btn text-muted transition-colors duration-150 hover:text-ink " +
          (className ?? "")
        }
      >
        <RotateCcw size={12} aria-hidden />
        Reset demo data
      </button>
      <Modal open={open} onClose={() => setOpen(false)} label="Reset demo data">
        <form action={resetDemoData} className="p-5">
          <p className="font-serif text-[24px] font-semibold leading-8">Reset the demo?</p>
          <p className="mt-2 text-sm text-muted">
            Every notice, chat, payment, mark and account made since the demo was set up is deleted, and the
            campus goes back to its starting state. Everyone is signed out, you included.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)} data-autofocus>
              Keep everything
            </Button>
            <Confirm />
          </div>
        </form>
      </Modal>
    </>
  );
}
