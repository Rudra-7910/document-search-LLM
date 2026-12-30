import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Workspace, WorkspaceInput } from "@/types/workspace";

// The list includes my role and the available notebooks in each workspace.
export function useWorkspaces() {
  return useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => {
      const { data } = await api.get<{ workspaces: Workspace[] }>("/workspaces");
      return data.workspaces;
    },
  });
}

export function useCreateWorkspace() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: WorkspaceInput) => api.post("/workspaces", data),
    onSuccess: () => client.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useUpdateWorkspace(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (data: WorkspaceInput) => api.patch(`/workspaces/${id}`, data),
    onSuccess: () => client.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}

export function useDeleteWorkspace() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/workspaces/${id}`),
    onSuccess: (_, id) => {
      // A deleted workspace's sources should disappear from the cache too.
      client.removeQueries({ queryKey: ["sources", id] });
      return client.invalidateQueries({ queryKey: ["workspaces"] });
    },
  });
}
