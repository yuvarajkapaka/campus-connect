import { requireUser } from "@/lib/auth";
import { todayLabel } from "@/lib/format";
import { listPosts } from "@/lib/queries";
import { BoardView } from "./board-view";

export const metadata = { title: "Board" };

export default async function BoardPage() {
  const user = await requireUser();
  return <BoardView posts={listPosts(user.id)} today={todayLabel()} />;
}
