import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Source, SourceInput } from "@/types/source";

// Including the workspace ID keeps each workspace's sources in its own cache.
export function useSources(workspaceId: string) {
  return useQuery({
    queryKey: ["sources", workspaceId],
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
    queryFn: async () => {
      const { data } = await api.get<{ source: Source }>(`/sources/${sourceId}`);
      return data.source;
    },
  });
}

export function useCreateSource(workspaceId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: SourceInput) => api.post("/sources", { ...data, workspaceId }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["sources", workspaceId] }),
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
