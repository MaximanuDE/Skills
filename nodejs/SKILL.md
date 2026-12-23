---
name: nodejs
description: Server und Werkzeuge mit Node.js 26 und 24 bauen. Laden bei Backend in JavaScript oder TypeScript, package.json, ES-Modulen, Express 5, Fastify, Hono, REST-APIs, node:sqlite, node:test, Umgebungsvariablen, Datenbank mit Drizzle, Anmeldung, Sicherheit, Streams, Docker oder TypeScript ohne Build-Schritt.
---

# Node.js

Stand: **Node 26.15 LTS** („Lithium“). Auch gepflegt: 24 LTS, 22 LTS. Doku: https://nodejs.org/api/

Für Produktion eine LTS-Version nehmen, in `package.json` unter `engines` festhalten.

## Was Node heute selbst kann

| Früher installiert | Eingebaut |
|---|---|
| ts-node, tsx (für einfache Fälle) | `node app.ts` |
| dotenv | `node --env-file=.env app.ts`, `--env-file-if-exists` |
| nodemon | `node --watch app.ts` |
| Jest, Mocha | `node --test` |
| axios, node-fetch | `fetch` |
| better-sqlite3 | `node:sqlite` |
| uuid | `crypto.randomUUID()` |
| glob, rimraf | `fs.glob()`, `fs.rm(path, { recursive: true, force: true })` |
| chalk | `util.styleText("red", "Fehler")` |
| yargs (einfach) | `util.parseArgs()` |
| ws (nur Client) | `WebSocket` |

## TypeScript ohne Build

Node entfernt die Typen beim Start, **prüft sie aber nicht**. Prüfen übernimmt `tsc --noEmit`.

- Endung angeben: `import { db } from "./db.ts"`.
- Typen mit `import type` importieren.
- Nicht erlaubt: `enum`, `namespace` mit Code, Parameter-Eigenschaften (`constructor(private x)`). `erasableSyntaxOnly` meldet sie. Der Schalter `--experimental-transform-types` ist in 26 entfernt.
- `tsconfig.json` wird nicht gelesen, `paths` wirken also nicht. Stattdessen `imports` in `package.json`.
- Kein `.tsx`. Dafür oder für volle Unterstützung: `tsx` oder ein Bundler.

```json
{
  "name": "api",
  "type": "module",
  "engines": {"node": ">=24"},
  "imports": {"#src/*": "./src/*"},
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.ts",
    "start": "node src/server.ts",
    "check": "tsc --noEmit",
    "test": "node --test"
  }
}
```

Passende `tsconfig.json` im Skill `typescript`.

## Module

- `"type": "module"` und `import`. `__dirname` heißt `import.meta.dirname`.
- Eingebaute Module mit `node:` schreiben: `import { readFile } from "node:fs/promises"`.
- `await` geht auf oberster Ebene.
- CommonJS-Pakete lassen sich normal importieren. `require()` kann inzwischen auch ES-Module laden, wenn sie kein `await` auf oberster Ebene haben.

## Welches Framework?

| Wahl | Wann |
|---|---|
| **Hono 5** | neu, klein, läuft auch auf Cloudflare, Bun, Deno |
| **Fastify 5** | große API auf Node, schnelle Prüfung mit Schema |
| **Express 5** | vorhandene Projekte, viele Anleitungen |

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
  if (!todo) throw new HTTPException(404, { message: "Nicht gefunden" });
  return c.json(todo);
});

app.post("/todos", zValidator("json", z.object({ title: z.string().min(1) })), async (c) => {
  const { title } = c.req.valid("json");
  return c.json(await createTodo(title), 201);
});

app.onError((error, c) => {
  if (error instanceof HTTPException) return error.getResponse();
  console.error(error);
  return c.json({ error: "Interner Fehler" }, 500);
});

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });
```

### Express 5

```ts
import express, { type ErrorRequestHandler } from "express";

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/todos/:id", async (req, res) => {
  const todo = await findTodo(req.params.id); // Fehler gehen von selbst an den Fehler-Handler
  if (!todo) {
    res.status(404).json({ error: "Nicht gefunden" });
    return;
  }
  res.json(todo);
});

const onError: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Interner Fehler" });
};
app.use(onError); // zuletzt, mit genau vier Parametern
```

Unterschiede zu Express 4: Fehler in `async`-Handlern werden gefangen, Platzhalter brauchen Namen (`/*splat` statt `*`), freiwillige Teile `/{:lang}` statt `/:lang?`, `req.query` ist nur lesbar, `req.body` ist ohne Parser `undefined`, `res.json(obj, status)` gibt es nicht mehr.

### Fastify 5

Schemas müssen vollständige JSON-Schemas sein (`type: "object"`, `properties`). `listen({ port, host: "0.0.0.0" })` verlangt ein Objekt.

## Konfiguration prüfen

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

So bricht der Start sofort mit klarer Meldung ab. `.env` nie einchecken, `.env.example` schon.

## Datenbank

```ts
import { DatabaseSync } from "node:sqlite"; // ab Node 26 heißt die Klasse Database

const db = new DatabaseSync("app.db");
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const byId = db.prepare("SELECT id, title FROM todos WHERE id = ?");
const todo = byId.get(id);
```

`node:sqlite` arbeitet synchron: gut für kleine Dienste und Werkzeuge. Sonst PostgreSQL, z. B. mit Drizzle:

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
await db.insert(todos).values({ title: "Einkaufen" }).returning();
```

Migrationen: `npx drizzle-kit generate`, dann `npx drizzle-kit migrate`. SQL nie aus Text zusammensetzen, immer Platzhalter.

## Tests

```ts
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

describe("total", () => {
  it("rechnet Rabatt ab", () => {
    assert.equal(total([{ price: 100 }], 0.1), 90);
  });

  it("ruft den Versand einmal auf", async () => {
    const send = mock.fn(async () => {});
    await notify(send);
    assert.equal(send.mock.callCount(), 1);
  });
});
```

`node --test --watch`, Abdeckung mit `--experimental-test-coverage`. Bei Vite-Projekten Vitest nehmen.

## Nebenläufigkeit

- Unabhängiges gleichzeitig: `await Promise.all([a(), b()])`. `await` in einer Schleife ist nacheinander.
- Viele Aufgaben begrenzen, z. B. mit `p-limit`.
- Der Event Loop darf nicht blockieren: keine `…Sync`-Aufrufe in Anfragen, schwere Rechnung in `worker_threads`.
- Zeitgrenze für alles nach außen: `fetch(url, { signal: AbortSignal.timeout(5000) })`.
- Große Dateien als Stream: `await pipeline(source, transform, target)` aus `node:stream/promises`. Nie `.pipe()` ohne Fehlerbehandlung.

## Sicherheit

- Alle Eingaben mit Schema prüfen, Größe begrenzen.
- Passwörter mit Argon2id oder `crypto.scrypt`, nie mit SHA-256.
- Sitzung als Cookie mit `HttpOnly`, `Secure`, `SameSite=Lax`. Fertige Lösung: Better Auth.
- Berechtigung je Datensatz prüfen: Gehört dieser Eintrag dem angemeldeten Nutzer?
- Anfragen begrenzen (Rate Limit), CORS nur für bekannte Herkunft, Sicherheits-Header (`helmet`, bei Hono `secureHeaders()`).
- Dateipfade aus Eingaben mit `path.resolve` bilden und prüfen, dass sie im erlaubten Ordner liegen.
- Rechte einschränken: `node --permission --allow-fs-read=./data --allow-net app.ts`.
- Abhängigkeiten: Lockfile einchecken, in CI `npm ci`, regelmäßig `npm audit`.

## Betrieb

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

- `CMD` mit `node` direkt, nicht mit `npm start`: sonst kommen Stoppsignale nicht an.
- Protokolle als JSON auf die Konsole, z. B. mit `pino`.
- Nach `uncaughtException` sauber beenden und neu starten lassen, nicht weiterlaufen.
