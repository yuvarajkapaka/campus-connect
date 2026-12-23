import { getUser } from "@/lib/auth";
import { get } from "@/lib/db";

/** The photo on a Lost & Found card. Signed-in people only, like the page it appears on. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response("Signed out", { status: 401 });
  const { id } = await params;
  const photo = get<{ mime: string; data: Uint8Array<ArrayBuffer> }>("SELECT mime, data FROM photos WHERE item_id = ?", id);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.mime,
      "X-Content-Type-Options": "nosniff",
      // A photo never changes once posted, but only this browser may keep it.
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}
