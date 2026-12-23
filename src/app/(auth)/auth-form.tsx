"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/lib/actions";
import { DEPTS, YEARS } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";

const empty: AuthState = {};

function ErrorNote({ state }: { state: AuthState }) {
  return state.error ? (
    <p role="alert" className="rounded-btn border border-red-text/30 bg-red-wash px-3 py-2 text-sm text-red-text">
      {state.error}
    </p>
  ) : null;
}

type Demo = { email: string; password: string; role: string; who: string };

/** One-click sign-in as a demo account. */
function DemoButton({ demo }: { demo: Demo }) {
  const [state, action, pending] = useActionState(signIn, empty);
  return (
    <form action={action}>
      <input type="hidden" name="email" value={demo.email} />
      <input type="hidden" name="password" value={demo.password} />
      <button
        type="submit"
        disabled={pending}
        className="group flex w-full items-center justify-between gap-3 rounded-btn border border-line-strong bg-surface px-3 py-2 text-left transition-[background-color,border-color,scale] duration-150 ease-out-quiet hover:border-muted hover:bg-sunken active:scale-[0.99] disabled:opacity-60"
      >
        <span>
          <span className="block text-sm font-medium">{pending ? "Opening…" : demo.role}</span>
          <span className="meta block text-muted">{demo.who}</span>
        </span>
        <ArrowRight size={16} aria-hidden className="text-muted transition-[translate,color] duration-200 ease-out-quiet group-hover:translate-x-1 group-hover:text-ink" />
      </button>
      <ErrorNote state={state} />
    </form>
  );
}

export function SignInForm({ demos }: { demos: Demo[] }) {
  const [state, action, pending] = useActionState(signIn, empty);

  return (
    <div className="mx-auto w-full max-w-[360px]">
      <p className="meta text-muted">Welcome back</p>
      <h2 className="mt-1 font-serif text-[40px] font-semibold leading-[1.05] tracking-[-0.015em]">
        Sign <em>in</em>
      </h2>

      <form action={action} className="mt-7 grid gap-4">
        <Input
          label="College email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder="you@campus.ac.in"
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <ErrorNote state={state} />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Signing in" : "Sign in"}
          <ArrowRight size={16} aria-hidden />
        </Button>
      </form>

      <p className="mt-5 text-sm text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-ink underline underline-offset-2">
          Make an account
        </Link>
      </p>

      <div className="mt-8 border-t border-dashed border-line-strong pt-5">
        <p className="text-sm text-muted">Just looking around? Try it from each side of the campus:</p>
        <div className="mt-3 grid gap-2">
          {demos.map((d) => (
            <DemoButton key={d.email} demo={d} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, empty);

  return (
    <div className="mx-auto w-full max-w-[360px]">
      <p className="meta text-muted">Takes about a minute</p>
      <h2 className="mt-1 font-serif text-[40px] font-semibold leading-[1.05] tracking-[-0.015em]">
        Join the <em>board</em>
      </h2>

      <form action={action} className="mt-7 grid gap-4">
        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          required
          maxLength={40}
          defaultValue={state.name}
          placeholder="As your batchmates know you"
        />
        <Input
          label="College email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          placeholder="you@campus.ac.in"
        />
        <div className="grid grid-cols-2 gap-4">
          <Select label="Department" name="dept" defaultValue="CSE">
            {DEPTS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
          <Select label="Year" name="year" defaultValue="1st yr">
            {YEARS.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </Select>
        </div>
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
        />
        <ErrorNote state={state} />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Setting you up" : "Create account"}
          <ArrowRight size={16} aria-hidden />
        </Button>
      </form>

      <p className="mt-5 text-sm text-muted">
        Already on the board?{" "}
        <Link href="/login" className="font-medium text-ink underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </div>
  );
}
