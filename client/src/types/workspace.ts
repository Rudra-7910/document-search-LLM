export type WorkspaceInput = {
  name: string;
  slug: string;
};

export type Workspace = WorkspaceInput & {
  id: string;
  role: string;
  notebooks: { id: string; title: string }[];
  updatedAt: string;
};
