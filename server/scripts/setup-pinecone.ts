import "dotenv/config";
import { Pinecone } from "@pinecone-database/pinecone";
import { EMBEDDING_DIMENSIONS } from "../src/lib/ai-policy.js";
import { getPineconeIndex, indexName } from "../src/lib/pinecone.js";

const client = new Pinecone();
const { indexes } = await client.indexes.list();
if (!indexes?.some((item) => item.name === indexName)) {
  await client.indexes.create({
    name: indexName,
    deployment: { deploymentType: "managed", cloud: "aws", region: "us-east-1" },
    schema: { fields: {
      embedding: { type: "dense_vector", dimension: EMBEDDING_DIMENSIONS, metric: "cosine" },
      text: { type: "string", fullTextSearch: {} },
    } },
    waitUntilReady: true,
    timeout: 120_000,
  });
}
await getPineconeIndex();
console.log(`Pinecone index ${indexName} is ready for hybrid search.`);
