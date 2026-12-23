"use client";

import { useState, useTransition } from "react";
import { changePassword } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    start(async () => {
      const result = await changePassword({ current, next });
      setError(result.ok ? null : result.error);
      if (!result.ok) return;
      setCurrent("");
      setNext("");
      setSaved(true);
    });
  }

  return (
    <form onSubmit={submit} className="grid max-w-[360px] gap-4">
      <Input
        label="Current password"
        type="password"
        autoComplete="current-password"
        required
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
      />
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters. Other devices get signed out."
        required
        minLength={8}
        value={next}
        onChange={(e) => setNext(e.target.value)}
      />
      {error ? <p role="alert" className="text-sm text-red-text">{error}</p> : null}
      {saved ? <p role="status" className="text-sm text-green-text">Password changed.</p> : null}
      <Button type="submit" variant="accent" disabled={pending} className="justify-self-start">
        {pending ? "Changing" : "Change password"}
      </Button>
    </form>
  );
}
