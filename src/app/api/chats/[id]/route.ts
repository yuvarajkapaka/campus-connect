import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { isMember, listMessages } from "@/lib/queries";

/** Polled by an open chat thread: the other person's messages since `after`. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Signed out" }, { status: 401 });

  const { id } = await params;
  if (!isMember(id, user.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  return NextResponse.json(
    { messages: listMessages(id, user.id, after) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
