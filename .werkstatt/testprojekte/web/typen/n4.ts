declare const id:number;
import { DatabaseSync } from "node:sqlite"; // ab Node 26 heißt die Klasse Database

const db = new DatabaseSync("app.db");
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
const byId = db.prepare("SELECT id, title FROM todos WHERE id = ?");
const todo = byId.get(id);
