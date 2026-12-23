declare const id:number;
import { DatabaseSync } from "node:sqlite"; // renamed to Database in Node 26.11, the old name still works

const db = new DatabaseSync("app.db");
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const byId = db.prepare("SELECT id, title FROM todos WHERE id = ?");
const todo = byId.get(id);
