---
name: nodejs
description: Build servers and tools with Node.js 26 and 24. Load for backends in JavaScript or TypeScript, package.json, ES modules, Express 5, Fastify, Hono, REST APIs, node:sqlite, node:test, environment variables, databases with Drizzle, authentication, security, streams, Docker or TypeScript without a build step.
---

# Node.js

As of: **Node 26.15 LTS** ("Lithium"). Also maintained: 24 LTS, 22 LTS. Docs: https://nodejs.org/api/

Use an LTS version in production and pin it in `package.json` under `engines`.

## What Node can do on its own today

| Previously installed | Built in |
|---|---|
| ts-node, tsx (for simple cases) | `node app.ts` |
| dotenv | `node --env-file=.env app.ts`, `--env-file-if-exists` |
| nodemon | `node --watch app.ts` |
| Jest, Mocha | `node --test` |
| axios, node-fetch | `fetch` |
| better-sqlite3 | `node:sqlite` |
| uuid | `crypto.randomUUID()` |
| glob, rimraf | `fs.glob()`, `fs.rm(path, { recursive: true, force: true })` |
| chalk | `util.styleText("red", "Error")` |
| yargs (simple) | `util.parseArgs()` |
| ws (client only) | `WebSocket` |

## TypeScript without a build

Node strips the types at startup but **does not check them**. Checking is done by `tsc --noEmit`.

- Include the extension: `import { db } from "./db.ts"`.
- Import types with `import type`.
- Not allowed: `enum`, `namespace` with code, parameter properties (`constructor(private x)`). `erasableSyntaxOnly` reports them. The `--experimental-transform-types` flag has been removed in 26.
- `tsconfig.json` is not read, so `paths` have no effect. Use `imports` in `package.json` instead.
- No `.tsx`. For that, or for full support: `tsx` or a bundler.

```json
{
  "name": "api",
  "type": "module",
  "engines": {"node": ">=26.11"},
  "imports": {"#src/*": "./src/*"},
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.ts",
    "start": "node src/server.ts",
    "check": "tsc --noEmit",
    "test": "node --test"
  }
}
```

A matching `tsconfig.json` is in the `typescript` skill.

## Modules

- `"type": "module"` and `import`. `__dirname` is now `import.meta.dirname`.
- Write built-in modules with `node:`: `import { readFile } from "node:fs/promises"`.
- `await` works at the top level.
- CommonJS packages can be imported normally. `require()` can now also load ES modules if they have no top-level `await`.

## Which framework?

| Choice | When |
|---|---|
| **Hono 5** | new, small, also runs on Cloudflare, Bun, Deno |
| **Fastify 5** | large API on Node, fast schema validation |
| **Express 5** | existing projects, many tutorials |

### Hono

```ts
import { serve } from "@hono/node-server";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import * as z from "zod";

const app = new Hono();

app.get("/todos/:id", async (c) => {
  const todo = await findTodo(c.req.param("id"));
  if (!todo) throw new HTTPException(404, { message: "Not found" });
  return c.json(todo);
});

app.post("/todos", zValidator("json", z.object({ title: z.string().min(1) })), async (c) => {
  const { title } = c.req.valid("json");
  return c.json(await createTodo(title), 201);
});

app.onError((error, c) => {
  if (error instanceof HTTPException) return error.getResponse();
  console.error(error);
  return c.json({ error: "Internal error" }, 500);
});

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
```

### Express 5

```ts
import express, { type ErrorRequestHandler } from "express";

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/todos/:id", async (req, res) => {
  const todo = await findTodo(req.params.id); // errors go to the error handler automatically
  if (!todo) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json(todo);
});

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal error" });
};
app.use(onError); // last, with exactly four parameters
```

Differences from Express 4: errors in `async` handlers are caught, wildcards need names (`/*splat` instead of `*`), optional parts are `/{:lang}` instead of `/:lang?`, `req.query` is read-only, `req.body` is `undefined` without a parser, `res.json(obj, status)` no longer exists.

### Fastify 5

Schemas must be complete JSON Schemas (`type: "object"`, `properties`). `listen({ port, host: "0.0.0.0" })` requires an object.

## Validating configuration

```ts
import * as z from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().default(3000),
    SESSION_SECRET: z.string().min(32),
  })
  .parse(process.env);
```

This way startup aborts immediately with a clear message. Never commit `.env`, but do commit `.env.example`.

## Database

```ts
import { Database } from "node:sqlite"; // Node 26.11 or later

const db = new Database("app.db");
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const byId = db.prepare("SELECT id, title FROM todos WHERE id = ?");
const todo = byId.get(id);
```

`node:sqlite` is synchronous: good for small services and tools. The old name `DatabaseSync` is deprecated. `@types/node` 26.6 does not know `Database` yet, so until it does, add a `sqlite.d.ts`:

```ts
import "node:sqlite";
declare module "node:sqlite" {
  export { DatabaseSync as Database };
}
```

Otherwise PostgreSQL, e.g. with Drizzle:

```ts
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const todos = pgTable("todos", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  title: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
});

const db = drizzle(process.env.DATABASE_URL!);
const rows = await db.select().from(todos).where(eq(todos.id, 1));
await db.insert(todos).values({ title: "Buy groceries" }).returning();
```

Migrations: `npx drizzle-kit generate`, then `npx drizzle-kit migrate`. Never build SQL from strings, always use placeholders.

## Tests

```ts
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

describe("total", () => {
  it("applies the discount", () => {
    assert.equal(total([{ price: 100 }], 0.1), 90);
  });

  it("calls send once", async () => {
    const send = mock.fn(async () => {});
    await notify(send);
    assert.equal(send.mock.callCount(), 1);
  });
});
```

`node --test --watch`, coverage with `--experimental-test-coverage`. Use Vitest for Vite projects.

## Concurrency

- Run independent work concurrently: `await Promise.all([a(), b()])`. `await` in a loop is sequential.
- Limit large numbers of tasks, e.g. with `p-limit`.
- The event loop must not block: no `…Sync` calls in requests, heavy computation in `worker_threads`.
- Timeout for every outgoing call: `fetch(url, { signal: AbortSignal.timeout(5000) })`.
- Large files as a stream: `await pipeline(source, transform, target)` from `node:stream/promises`. Never `.pipe()` without error handling.

## Security

- Validate all input with a schema, limit its size.
- Passwords with Argon2id or `crypto.scrypt`, never with SHA-256.
- Session as a cookie with `HttpOnly`, `Secure`, `SameSite=Lax`. Ready-made solution: Better Auth.
- Check authorization per record: does this entry belong to the logged-in user?
- Limit requests (rate limit), CORS only for known origins, security headers (`helmet`, in Hono `secureHeaders()`).
- Build file paths from input with `path.resolve` and check that they are inside the allowed folder.
- Restrict permissions: `node --permission --allow-fs-read=./data --allow-net app.ts`.
- Dependencies: commit the lockfile, use `npm ci` in CI, run `npm audit` regularly.

## Operations

```ts
const server = serve({ fetch: app.fetch, port: env.PORT });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
```

```dockerfile
FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
CMD ["node", "src/server.ts"]
```

- `CMD` with `node` directly, not with `npm start`: otherwise stop signals do not arrive.
- Logs as JSON to the console, e.g. with `pino`.
- After `uncaughtException`, shut down cleanly and let the process be restarted, do not keep running.
