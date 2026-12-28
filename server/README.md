# Notebook LLM server

Run these commands from `server/` with Node.js 24. On a fresh checkout, copy
`.env.example` to `.env` and paste both connection strings from the same Neon
branch, database and role. Use pooling for `DATABASE_URL` and turn pooling off
for `DIRECT_URL`. Keep both values in the server environment.

```sh
npm ci
npm run dev
```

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
