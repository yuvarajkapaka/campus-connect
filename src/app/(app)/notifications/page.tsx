import { requireUser } from "@/lib/auth";
import { listNotifications } from "@/lib/queries";
import { NotificationsView } from "./notifications-view";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  return <NotificationsView notifications={listNotifications(user.id)} />;
}
