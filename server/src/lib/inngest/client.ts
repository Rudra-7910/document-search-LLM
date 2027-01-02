import "dotenv/config";
import { eventType, Inngest } from "inngest";
import { sourceIdParamSchema } from "../../validators/source.validator.js";

export const inngest = new Inngest({ id: "notebook-llm" });

// Pass only the ID. The worker loads the document from Postgres.
export const sourceCreated = eventType("source/created", { schema: sourceIdParamSchema });
