import { AppHeader } from "@/components/AppHeader";
import { NotebookChat } from "@/components/chat/NotebookChat";
import { requireUser } from "@/lib/session";

export default async function ChatPage({ params }: {
  params: Promise<{ workspaceId: string }>;
}) {
  const user = await requireUser();
  const { workspaceId } = await params;
  return (
    <>
      <AppHeader name={user.name} />
      <NotebookChat key={workspaceId} workspaceId={workspaceId} />
    </>
  );
}
