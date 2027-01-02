import { Router, type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import * as chat from "../controllers/chat.controller.js";
import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../types/app-errors.js";
import { asyncHandler } from "../utils/async-handler.js";

// The workspace router has already verified the session.
export const chatRouter = Router({ mergeParams: true });
chatRouter.get("/", asyncHandler(chat.listConversations));
chatRouter.post("/messages", asyncHandler(chat.sendMessage));
chatRouter.get("/:conversationId", asyncHandler(chat.getConversation));
chatRouter.patch("/:conversationId", asyncHandler(chat.renameConversation));
chatRouter.delete("/:conversationId", asyncHandler(chat.deleteConversation));

const chatError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "Invalid chat request.", issues: error.issues });
  } else if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
  } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    res.status(404).json({ error: "Conversation unavailable or changed. Refresh and try again." });
  } else {
    console.error("Chat failed", error.name, error.status ?? error.code);
    res.status(502).json({ error: "Couldn’t complete this request. Your question was not saved. Try again." });
  }
};
chatRouter.use(chatError);
