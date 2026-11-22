import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/queries";
import { LostFoundView } from "./lost-found-view";

export const metadata = { title: "Lost & Found" };

export default async function LostFoundPage() {
  const user = await requireUser();
  return <LostFoundView items={listItems(user.id)} />;
}
