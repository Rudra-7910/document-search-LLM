import { createWorkspace, deleteWorkspace, findWorkspaceByIdAndUserId, findWorkspaceByUserId, updateWorkspace } from "../repository/workspace.repository.js";

export async function getWorkspacesForUser(userId: string) {
    const workspace = await findWorkspaceByUserId(userId);
    if(!workspace) {
        throw new Error("No workspaces found for user");
    }
    return workspace;
}

export async function createWorkspaceForUser(userId: string, data: { name: string; slug: string }) {
    const workspace = await createWorkspace(userId, data);
    return workspace;
}