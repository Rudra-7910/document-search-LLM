import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";
import { db as prisma } from "../lib/db.js";
import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  workspaceIdParamSchema,
  type CreateWorkspaceInput,
  type UpdateWorkspaceInput,
} from "../validators/workspace.validator.js";

// I choose the workspace fields Prisma should return from each query.
export const workspaceSelect = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.WorkspaceSelect;

// I let Prisma build the TypeScript type from the fields I selected above.
export type WorkspaceRecord = Prisma.WorkspaceGetPayload<{
  select: typeof workspaceSelect;
}>;

// I reject blank user IDs here. Better Auth already verified the session.
const userIdSchema = z.string().trim().min(1, "User ID is required");

// I use some to find workspaces with at least one membership for this user.
export async function findWorkspaceByUserId(userId: string): Promise<WorkspaceRecord[]> {
  return prisma.workspace.findMany({
    where: {
      memberships: { some: { userId: userIdSchema.parse(userId) } },
    },
    select: workspaceSelect,
  });
}

// I return one workspace if the user is a member, or null if there is no match.
export async function findWorkspaceByIdAndUserId(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceRecord | null> {
  const { workspaceId: id } = workspaceIdParamSchema.parse({ workspaceId });

  return prisma.workspace.findFirst({
    where: {
      id,
      memberships: { some: { userId: userIdSchema.parse(userId) } },
    },
    select: workspaceSelect,
  });
}

// I create the workspace and its first OWNER membership together in one Prisma call.
export async function createWorkspace(
  userId: string,
  data: CreateWorkspaceInput,
): Promise<WorkspaceRecord> {
  const { name, slug } = createWorkspaceSchema.parse(data);

  return prisma.workspace.create({
    data: {
      name,
      slug,
      memberships: {
        create: { userId: userIdSchema.parse(userId), role: "OWNER" },
      },
    },
    select: workspaceSelect,
  });
}

// I build a filter that requires this user to be an OWNER of this specific workspace.
function ownedWorkspaceWhere(workspaceId: string, userId: string) {
  const { workspaceId: id } = workspaceIdParamSchema.parse({ workspaceId });

  return {
    id,
    memberships: { some: { userId: userIdSchema.parse(userId), role: "OWNER" } },
  };
}

// I check ownership in the update itself so I can skip a separate lookup.
export async function updateWorkspace(
  workspaceId: string,
  userId: string,
  data: UpdateWorkspaceInput,
): Promise<WorkspaceRecord> {
  return prisma.workspace.update({
    where: ownedWorkspaceWhere(workspaceId, userId),
    data: updateWorkspaceSchema.parse(data),
    select: workspaceSelect,
  });
}

// I reuse the owner filter so knowing the workspace ID alone cannot authorize a delete.
export async function deleteWorkspace(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceRecord> {
  return prisma.workspace.delete({
    where: ownedWorkspaceWhere(workspaceId, userId),
    select: workspaceSelect,
  });
}
