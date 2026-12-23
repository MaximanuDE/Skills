import * as z from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url(),
    PORT: z.coerce.number().default(3000),
    SESSION_SECRET: z.string().min(32),
  })
  .parse(process.env);
