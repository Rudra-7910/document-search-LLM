# Notebook LLM server

Run these commands from `server/` with Node.js 24. On a fresh checkout, copy
`.env.example` to `.env` and paste both connection strings from the same Neon
branch, database and role. Use pooling for `DATABASE_URL` and turn pooling off
for `DIRECT_URL`. Keep both values in the server environment.

```sh
npm ci
npm run dev
```

## Local source processing

Keep the Express server running. In a second terminal in `server/`, start Inngest
before adding sources.

```sh
npm run inngest:dev
```

Set `INNGEST_DEV=1` in `server/.env` for local use. The [local dashboard](http://127.0.0.1:8288)
shows workflow runs and retries. Express serves the workflow at `/api/inngest`.
When deploying with Inngest Cloud, remove `INNGEST_DEV` and set
`INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in the server environment.

After the API queues `source/created`, the worker saves chunks in Postgres,
embeds and uploads each batch to Pinecone, and marks the source ready.
The event contains only the source ID.

### PDF uploads

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`
in `server/.env`. Wait for `index-source` to appear in the local Inngest dashboard
before uploading. In a workspace, choose **Add source → PDF → Upload file**.

The owner can send one PDF (up to 10 MB) as multipart form data to
`POST /api/workspaces/:workspaceId/sources/import/pdf` with `file`, `notebookId`
and an optional `title`. Cloudinary stores the private file. Inngest downloads it
and runs `unpdf` before indexing the page-numbered chunks. Use a PDF with
selectable text and no password. Public PDF links still use Firecrawl.

## Health checks

Open [the database health check](http://localhost:3000/health/db) to run
`SELECT 1` through Prisma. A successful query returns HTTP 200. The separate
[`/health` endpoint](http://localhost:3000/health) checks Express alone.

## Working with Prisma

The initial schema intentionally has no models. The connected database already
contains tables. Use a separate development database for new models if those
tables belong to another project.

Import the shared Prisma client with `import { db } from "./lib/db.js";` in
files under `src/`. From another file in `src/lib/`, use `"./db.js"`.

- `npm run db:generate` regenerates the client after edits to `prisma/schema.prisma`.
- `npm run db:pull` reads the existing database structure into the local schema and regenerates the client. Review local schema changes before running it.
- `npm run db:studio` opens Prisma Studio.
- `npm run db:migrate` applies schema changes to a development database. For an existing database with tables, [baseline its migration history](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining) before adopting Prisma Migrate.

Run `npm run typecheck` to check types or `npm run build` followed by `npm start` to run the compiled server.
