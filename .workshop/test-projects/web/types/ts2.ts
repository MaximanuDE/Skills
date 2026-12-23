declare const response:Response;declare function save(x:unknown):void;
import * as z from "zod";

const User = z.object({
  id: z.uuid(),
  email: z.email(),
  age: z.coerce.number().int().min(0).optional(),
  role: z.enum(["admin", "user"]).default("user"),
});
type User = z.infer<typeof User>;

const result = User.safeParse(await response.json());
if (!result.success) {
  console.error(z.prettifyError(result.error));
} else {
  save(result.data);
}
