import { AppHeader } from "@/components/AppHeader";
import { WorkspaceSources } from "@/components/sources/WorkspaceSources";
import { requireUser } from "@/lib/session";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const user = await requireUser();
  const { workspaceId } = await params;
  return (
    <>
      <AppHeader name={user.name} />
      <WorkspaceSources key={workspaceId} workspaceId={workspaceId} />
    </>
  );
}
