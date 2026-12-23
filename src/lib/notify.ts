import { randomUUID } from "node:crypto";
import { run } from "./db";
import type { NotificationKind } from "./types";

/** Leaves a note for each person. `href` is where clicking it goes. */
export function notify(userIds: string[], kind: NotificationKind, body: string, href: string) {
  const now = Date.now();
  for (const id of userIds) {
    run(
      "INSERT INTO notifications (id, user_id, kind, body, href, created_at) VALUES (?,?,?,?,?,?)",
      randomUUID(),
      id,
      kind,
      body,
      href,
      now,
    );
  }
}
