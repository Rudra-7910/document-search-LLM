import { Prisma } from "../generated/prisma/client.js";
import { createWorkspace, deleteWorkspace, findWorkspaceByIdAndUserId, findWorkspaceByUserId, updateWorkspace } from "../repository/workspace.repository.js";
import { ConflictError, NotFoundError } from "../types/app-errors.js";
import type { UpdateWorkspaceInput } from "../validators/workspace.validator.js";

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

function handleWorkspaceWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") throw new NotFoundError("Workspace not found");
        if (error.code === "P2002") throw new ConflictError("Workspace slug already exists");
    }
    throw error;
}

export async function updateWorkspaceForUser(
    userId: string,
    workspaceId: string,
    data: UpdateWorkspaceInput,
) {
    return updateWorkspace(workspaceId, userId, data).catch(handleWorkspaceWriteError);
}

export async function deleteWorkspaceForUser(userId: string, workspaceId: string) {
    return deleteWorkspace(workspaceId, userId).catch(handleWorkspaceWriteError);
}
