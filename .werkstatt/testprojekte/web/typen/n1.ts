declare function findTodo(x:string):Promise<object|null>;declare function createTodo(x:string):Promise<object>;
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
