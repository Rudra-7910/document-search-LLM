import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Source, SourceInput } from "@/types/source";

// Including the workspace ID keeps each workspace's sources in its own cache.
export function useSources(workspaceId: string) {
  return useQuery({
    queryKey: ["sources", workspaceId],
    // Refresh only while Inngest is working on a source in this workspace.
    refetchInterval: (query) =>
      query.state.data?.some((source) => source.status === "Processing") ? 4000 : false,
    queryFn: async () => {
      const { data } = await api.get<{ sources: Source[] }>("/sources", {
        params: { workspaceId },
      });
      return data.sources;
    },
  });
}

// I fetch the full content only when the user opens a source.
export function useSource(workspaceId: string, sourceId: string) {
  return useQuery({
    queryKey: ["sources", workspaceId, sourceId],
    refetchInterval: (query) => query.state.data?.status === "Processing" ? 4000 : false,
    queryFn: async () => {
      const { data } = await api.get<{ source: Source }>(`/sources/${sourceId}`);
      return data.source;
    },
  });
}

export function useCreateSource(workspaceId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (data: SourceInput) => {
      // Import routes take the workspace ID in the URL and accept only these fields.
      const imports = `/workspaces/${workspaceId}/sources/import`;
      const { notebookId, title, url } = data;
      if (data.type === "PDF" && data.file) {
        // Axios lets the browser set the multipart boundary that Multer reads.
        const form = new FormData();
        form.append("notebookId", notebookId);
        if (title) form.append("title", title);
        form.append("file", data.file);
        const response = await api.post<Source>(`${imports}/pdf`, form);
        return response.data;
      }
      if (data.type === "YouTube" || data.type === "URL") {
        const route = data.type === "YouTube" ? "youtube" : "website";
        const response = await api.post<Source>(`${imports}/${route}`, {
          notebookId, title, url, language: data.language,
        });
        return response.data;
      }
      const response = await api.post<{ source: Source }>("/sources", { ...data, workspaceId });
      return response.data.source;
    },
    // A queue outage can leave a saved source marked Failed. Refresh in that case too.
    onSettled: () => client.invalidateQueries({ queryKey: ["sources", workspaceId], exact: true }),
  });
}

export function useDeleteSource(workspaceId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) => api.delete(`/sources/${sourceId}`),
    onSuccess: () => client.invalidateQueries({ queryKey: ["sources", workspaceId] }),
  });
}

export function useBulkDeleteSources(workspaceId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sourceIds: string[]) => api.post("/sources/bulkdelete", { workspaceId, sourceIds }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["sources", workspaceId] }),
  });
}
