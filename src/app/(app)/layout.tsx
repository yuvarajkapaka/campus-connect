import { Shell } from "@/components/app/shell";
import { StoreProvider } from "@/components/app/store";
import { studentDesk } from "@/lib/academics";
import { requireUser } from "@/lib/auth";
import { todayLabel } from "@/lib/format";
import { listEvents, listRequests, totalUnread, unreadNotifications } from "@/lib/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <StoreProvider user={user}>
      <Shell
        unread={totalUnread(user.id)}
        notifications={unreadNotifications(user.id)}
        rail={{
          today: todayLabel(),
          events: listEvents(user.id).filter((e) => e.when === "today"),
          requests: listRequests(user.id).slice(0, 3),
          desk: user.role === "student" ? studentDesk(user.id, user.section) : null,
        }}
      >
        {children}
      </Shell>
    </StoreProvider>
  );
}
