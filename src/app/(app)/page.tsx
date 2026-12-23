import { requireUser } from "@/lib/auth";
import { todayLabel } from "@/lib/format";
import { listPosts } from "@/lib/queries";
import { BoardView } from "./board-view";

export const metadata = { title: "Board" };

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const user = await requireUser();
  const { notice } = await searchParams;
  return (
    <BoardView
      posts={listPosts(user.id)}
      today={todayLabel()}
      linked={typeof notice === "string" ? notice : null}
    />
  );
}
