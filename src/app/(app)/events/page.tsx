import { requireUser } from "@/lib/auth";
import { todayLabel } from "@/lib/format";
import { listEvents } from "@/lib/queries";
import { EventsView } from "./events-view";

export const metadata = { title: "Events" };

export default async function EventsPage() {
  const user = await requireUser();
  return <EventsView events={listEvents(user.id)} today={todayLabel()} />;
}
