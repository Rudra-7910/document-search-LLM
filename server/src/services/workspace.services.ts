import { Prisma } from "../generated/prisma/client.js";
import { deleteWorkspaceVectors } from "../lib/pinecone.js";
import { createWorkspace, deleteWorkspace, findWorkspaceByIdAndUserId, findWorkspaceByUserId, updateWorkspace } from "../repository/workspace.repository.js";
import { ConflictError, NotFoundError } from "../types/app-errors.js";
import type { UpdateWorkspaceInput } from "../validators/workspace.validator.js";

// I ask the repository for the user's workspaces. An empty list means no memberships.
export async function getWorkspacesForUser(userId: string) {
    const workspace = await findWorkspaceByUserId(userId);
    if(!workspace) {
        throw new Error("No workspaces found for user");
    }
    return workspace;
}

// I pass the logged-in user's ID so the repository can make them the owner.
export async function createWorkspaceForUser(userId: string, data: { name: string; slug: string }) {
    return createWorkspace(userId, data).catch(handleWorkspaceWriteError);
}

// I translate Prisma errors into app errors. The return type is never because I always throw.
function handleWorkspaceWriteError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // P2025 also covers a workspace that exists but belongs to another owner.
        if (error.code === "P2025") throw new NotFoundError("Workspace not found");
        if (error.code === "P2002") throw new ConflictError("Workspace slug already exists");
    }
    throw error;
}

// I send both IDs and the validated changes to the repository.
export async function updateWorkspaceForUser(
    userId: string,
    workspaceId: string,
    data: UpdateWorkspaceInput,
) {
    return updateWorkspace(workspaceId, userId, data).catch(handleWorkspaceWriteError);
}

// I use the same error handler for deletes and updates.
export async function deleteWorkspaceForUser(userId: string, workspaceId: string) {
    const workspace = await deleteWorkspace(workspaceId, userId).catch(handleWorkspaceWriteError);
    try {
        await deleteWorkspaceVectors(workspace.id);
    } catch {
        console.error("Could not remove Pinecone vectors for workspace", workspace.id);
    }
    return workspace;
}
