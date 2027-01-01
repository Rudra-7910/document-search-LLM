import { findImportNotebook } from "../repository/source.repository.js";
import { NotFoundError, UnauthorizedError } from "../types/app-errors.js";
import { asyncHandler } from "../utils/async-handler.js";
import { notebookIdParamSchema, workspaceIdParamSchema } from "../validators/workspace.validator.js";

// Only the workspace owner can import into an active notebook in this workspace.
export const requireImportAccess = asyncHandler(async (req, _res, next) => {
  const userId = req.session?.user.id;
  if (!userId) throw new UnauthorizedError();

  const { workspaceId } = workspaceIdParamSchema.parse(req.params);
  const { notebookId } = notebookIdParamSchema.parse(req.body);
  const notebook = await findImportNotebook(userId, workspaceId, notebookId);
  if (!notebook) throw new NotFoundError("Workspace or notebook not found");

  next();
});
