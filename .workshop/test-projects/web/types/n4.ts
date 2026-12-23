declare const id:number;
import { Database } from "node:sqlite"; // Node 26.11 or later

const db = new Database("app.db");
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const byId = db.prepare("SELECT id, title FROM todos WHERE id = ?");
const todo = byId.get(id);
