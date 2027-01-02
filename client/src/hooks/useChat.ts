import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ChatSummary, Conversation, Question } from "@/types/chat";

// Every notebook has its own history and cached conversations.
export function useChat(workspaceId: string, notebookId: string, id: string) {
  const client = useQueryClient();
  const url = `/workspaces/${workspaceId}/notebooks/${notebookId}/conversations`;
  const key = ["chats", workspaceId, notebookId];

  const history = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data } = await api.get<{ conversations: ChatSummary[] }>(url);
      return data.conversations;
    },
  });

  const thread = useQuery({
    queryKey: [...key, id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ conversation: Conversation }>(`${url}/${id}`);
      return data.conversation;
    },
  });

  function refreshHistory() {
    return client.invalidateQueries({ queryKey: key, exact: true });
  }

  const send = useMutation({
    mutationFn: async (question: Question) => {
      const { data } = await api.post<{ conversation: Conversation }>(`${url}/messages`, question);
      return data.conversation;
    },
    onSuccess: (conversation) => {
      client.setQueryData([...key, conversation.id], conversation);
      void refreshHistory();
    },
  });

  const rename = useMutation({
    mutationFn: (title: string) => api.patch(`${url}/${id}`, { title }),
    onSuccess: refreshHistory,
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`${url}/${id}`),
    onSuccess: () => {
      client.removeQueries({ queryKey: [...key, id] });
      void refreshHistory();
    },
  });

  return { history, thread, send, rename, remove };
}
