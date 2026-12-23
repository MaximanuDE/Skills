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
await db.insert(todos).values({ title: "Go shopping" }).returning();
