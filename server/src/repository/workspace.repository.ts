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

export const workspaceSelect = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.WorkspaceSelect;

export type WorkspaceRecord = Prisma.WorkspaceGetPayload<{
  select: typeof workspaceSelect;
}>;

const userIdSchema = z.string().trim().min(1, "User ID is required");

export async function findWorkspaceByUserId(userId: string): Promise<WorkspaceRecord[]> {
  return prisma.workspace.findMany({
    where: {
      memberships: { some: { userId: userIdSchema.parse(userId) } },
    },
    select: workspaceSelect,
  });
}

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

function ownedWorkspaceWhere(workspaceId: string, userId: string) {
  const { workspaceId: id } = workspaceIdParamSchema.parse({ workspaceId });

  return {
    id,
    memberships: { some: { userId: userIdSchema.parse(userId), role: "OWNER" } },
  };
}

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

export async function deleteWorkspace(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceRecord> {
  return prisma.workspace.delete({
    where: ownedWorkspaceWhere(workspaceId, userId),
    select: workspaceSelect,
  });
}
