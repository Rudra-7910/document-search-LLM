import { inngest, sourceCreated } from "./client.js";
import { AI_POLICY } from "../ai-policy.js";
import { finishIndexing } from "../../repository/source.repository.js";
import { sourceIdParamSchema } from "../../validators/source.validator.js";
import {
  embedAndIndexSource,
  handleIndexingFailure,
  prepareSourceChunks,
} from "../../services/source-processing.service.js";

export const indexSource = inngest.createFunction(
  {
    id: "index-source",
    triggers: sourceCreated,
    idempotency: "event.data.sourceId",
    retries: 3,
    // Only mark a source failed after Inngest has finished retrying.
    onFailure: async ({ event }) => {
      const input = sourceIdParamSchema.safeParse(event.data.event.data);
      if (input.success) await handleIndexingFailure(input.data.sourceId);
    },
  },
  async ({ event, step }) => {
    const { sourceId } = event.data;
    const count = await step.run("prepare-chunks", () => prepareSourceChunks(sourceId));
    if (!count) return;

    // A failed batch can retry without re-embedding earlier batches.
    const batchSize = AI_POLICY.embedding.batchSize;
    for (let offset = 0; offset < count; offset += batchSize) {
      const active = await step.run(`index-batch-${offset}`, () =>
        embedAndIndexSource(sourceId, offset, count),
      );
      if (!active) return;
    }

    await step.run("mark-ready", () => finishIndexing(sourceId));
  },
);
