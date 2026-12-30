import { AppHeader } from "@/components/AppHeader";
import { WorkspaceList } from "@/components/workspace/WorkspaceList";
import { requireUser } from "@/lib/session";

export default async function WorkspacesPage() {
  const user = await requireUser();
  return (
    <>
      <AppHeader name={user.name} />
      <WorkspaceList />
    </>
  );
}
