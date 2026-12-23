"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      illustration="board"
      title="This page came unpinned."
      line="Something broke on our side. Trying again usually sorts it."
      action={
        <Button variant="accent" size="sm" onClick={() => retry()}>
          Try again
        </Button>
      }
    />
  );
}
