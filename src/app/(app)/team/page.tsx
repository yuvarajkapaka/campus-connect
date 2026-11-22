import { requireUser } from "@/lib/auth";
import { listRequests } from "@/lib/queries";
import { TeamView } from "./team-view";

export const metadata = { title: "Team Finder" };

export default async function TeamPage() {
  const user = await requireUser();
  return <TeamView requests={listRequests(user.id)} />;
}
