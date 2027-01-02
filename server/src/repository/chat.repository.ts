import { db } from "../lib/db.js";
import { AI_POLICY } from "../lib/ai-policy.js";
import type { ChatScope } from "../validators/chat.validator.js";

const summary = { id: true, title: true, updatedAt: true } as const;
const messages = {
  orderBy: { createdAt: "asc" },
  select: {
    id: true, role: true, content: true, createdAt: true, sources: true,
    citations: { select: { sourceId: true, chunkId: true, title: true, page: true, snippet: true } },
  },
} as const;

// Notebook access is shared, but conversations belong to the signed-in user.
function notebookAccess(scope: ChatScope) {
  return {
    id: scope.notebookId,
    workspaceId: scope.workspaceId,
    deletedAt: null,
    archivedAt: null,
    workspace: { memberships: { some: { userId: scope.userId } } },
  };
}

function threadAccess(scope: ChatScope, id: string) {
  return { id, ...scope, notebook: notebookAccess(scope) };
}

export function listChats(scope: ChatScope) {
  return db.notebook.findFirst({
    where: notebookAccess(scope),
    select: { conversations: {
      where: scope, select: summary, orderBy: { updatedAt: "desc" },
    } },
  });
}

export function getChat(scope: ChatScope, id: string) {
  return db.conversation.findFirst({
    where: threadAccess(scope, id),
    select: { ...summary, messages },
  });
}

export function renameChat(scope: ChatScope, id: string, title: string) {
  return db.conversation.update({ where: threadAccess(scope, id), data: { title }, select: summary });
}

export function deleteChat(scope: ChatScope, id: string) {
  return db.conversation.delete({ where: threadAccess(scope, id), select: { id: true } });
}

// Check membership, selected sources and prior messages before calling the models.
export function getChatContext(scope: ChatScope, conversationId?: string, sourceIds?: string[]) {
  return db.notebook.findFirst({
    where: notebookAccess(scope),
    select: {
      sources: {
        where: {
          workspaceId: scope.workspaceId, status: "READY", deletedAt: null,
          id: sourceIds ? { in: sourceIds } : undefined,
        },
        select: { id: true },
      },
      conversations: {
        where: { ...scope, id: conversationId ?? "" },
        select: { id: true, updatedAt: true, messages: {
          orderBy: { createdAt: "desc" },
          take: AI_POLICY.chat.maxHistoryMessages,
          select: { role: true, content: true },
        } },
      },
    },
  });
}

// Never give the model raw search payloads. Check the ranked IDs against Postgres.
export function getPassages(scope: ChatScope, sourceIds: string[], chunkIds: string[]) {
  const { workspaceId, notebookId } = scope;
  return db.sourceChunk.findMany({
    where: {
      vectorId: { in: chunkIds }, workspaceId, notebookId, sourceId: { in: sourceIds },
      source: { workspaceId, notebookId, status: "READY", deletedAt: null, notebook: notebookAccess(scope) },
    },
    select: { id: true, vectorId: true, sourceId: true, text: true, pageNumber: true, source: { select: { title: true } } },
  });
}

export type Citation = {
  chunkId: string;
  sourceId: string;
  title: string;
  snippet: string;
  page: number | null;
  score: number;
};

type Answer = {
  content: string;
  citations: Citation[];
  generation: { model: string; promptTokens: number; completionTokens: number; latencyMs: number };
};

// Save both sides together. A model error cannot leave a half-written conversation.
export function saveTurn(
  scope: ChatScope,
  previous: { id: string; updatedAt: Date } | undefined,
  question: string,
  answer: Answer,
) {
  const now = new Date();
  const turn = {
    create: [
      { role: "USER" as const, content: question, createdAt: now },
      {
        role: "ASSISTANT" as const,
        content: answer.content,
        createdAt: new Date(now.getTime() + 1),
        sources: answer.citations.map((citation) => citation.chunkId),
        citations: { create: answer.citations },
        generations: { create: answer.generation },
      },
    ],
  };
  const select = { ...summary, messages };
  if (previous) {
    // Prevent concurrent replies from being appended to stale history.
    return db.conversation.update({
      where: { ...threadAccess(scope, previous.id), updatedAt: previous.updatedAt },
      data: { updatedAt: now, messages: turn },
      select,
    });
  }
  return db.conversation.create({
    data: {
      user: { connect: { id: scope.userId } },
      workspace: { connect: { id: scope.workspaceId } },
      notebook: { connect: notebookAccess(scope) },
      title: question.replace(/\s+/g, " ").slice(0, 80),
      messages: turn,
    },
    select,
  });
}
