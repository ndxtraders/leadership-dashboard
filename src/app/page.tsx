import { redirect } from "next/navigation";
import { isDatabaseConfigured } from "@/db";
import { getOptionalOrgSession } from "@/lib/auth";
import { loadWorkspaceDataForSession, getRecentWeekSlots } from "@/lib/workspace-data";
import LeadershipWorkspace from "@/components/LeadershipWorkspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbConfigured = isDatabaseConfigured();

  if (dbConfigured) {
    const session = await getOptionalOrgSession();
    if (!session) {
      redirect("/login");
    }

    const data = await loadWorkspaceDataForSession(session);
    return (
      <LeadershipWorkspace
        isLiveDb={true}
        initialOrgs={data.orgs}
        initialActiveOrgId={data.activeOrgId}
        initialUserId={data.currentUserId}
        weekSlots={data.weekSlots}
      />
    );
  }

  return <LeadershipWorkspace isLiveDb={false} weekSlots={getRecentWeekSlots(4)} />;
}
