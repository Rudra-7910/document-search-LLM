import type { Request, Response } from "express";
import * as chat from "../services/chat.services.js";
import { UnauthorizedError } from "../types/app-errors.js";
import { askSchema, chatParams, conversationParams, renameChatSchema } from "../validators/chat.validator.js";

// The account always comes from Better Auth, never from the body.
function scope(req: Request) {
  const userId = req.session?.user.id;
  if (!userId) throw new UnauthorizedError();
  return { ...chatParams.parse(req.params), userId };
}

export async function listConversations(req: Request, res: Response) {
  const conversations = await chat.listConversations(scope(req));
  res.json({ conversations });
}

export async function getConversation(req: Request, res: Response) {
  const { conversationId } = conversationParams.parse(req.params);
  const conversation = await chat.readConversation(scope(req), conversationId);
  res.json({ conversation });
}

export async function sendMessage(req: Request, res: Response) {
  const input = askSchema.parse(req.body);
  const conversation = await chat.askQuestion(scope(req), input);
  res.status(201).json({ conversation });
}

export async function renameConversation(req: Request, res: Response) {
  const { conversationId } = conversationParams.parse(req.params);
  const { title } = renameChatSchema.parse(req.body);
  const conversation = await chat.renameChat(scope(req), conversationId, title);
  res.json({ conversation });
}

export async function deleteConversation(req: Request, res: Response) {
  const { conversationId } = conversationParams.parse(req.params);
  await chat.deleteChat(scope(req), conversationId);
  res.status(204).end();
}
