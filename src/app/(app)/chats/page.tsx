import { requireUser } from "@/lib/auth";
import { isMember, listConversations, listMessages } from "@/lib/queries";
import { ChatsView } from "./chats-view";

export const metadata = { title: "Chats" };

export default async function ChatsPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const user = await requireUser();
  const { c } = await searchParams;
  const conversations = listConversations(user.id);

  // ?c= picks a chat explicitly (and opens the thread on phones); otherwise show the newest.
  const picked = c && isMember(c, user.id) ? c : null;
  const activeId = picked ?? conversations[0]?.id ?? null;

  return (
    <ChatsView
      conversations={conversations}
      activeId={activeId}
      threadOpen={picked !== null}
      messages={activeId ? listMessages(activeId, user.id) : []}
    />
  );
}
