-- Existing conversations have no recorded author. Avoid assigning them to the wrong user.
ALTER TABLE "conversations" ADD COLUMN "userId" TEXT NOT NULL;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
CREATE INDEX "conversations_userId_notebookId_updatedAt_idx"
  ON "conversations"("userId", "notebookId", "updatedAt");
