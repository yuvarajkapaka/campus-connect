import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { totalUnread, unreadNotifications } from "@/lib/queries";

/** Polled by the shell so the unread badges stay right without a page load. */
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Signed out" }, { status: 401 });
  return NextResponse.json(
    { chats: totalUnread(user.id), notifications: unreadNotifications(user.id) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
