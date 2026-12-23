declare function findTodo(x:string):Promise<object|null>;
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
