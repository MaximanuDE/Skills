const exists=async(e:string)=>e==="x";
// src/actions/index.ts
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";

export const server = {
  subscribe: defineAction({
    accept: "form",
    input: z.object({ email: z.email() }),
    handler: async ({ email }, context) => {
      if (await exists(email)) throw new ActionError({ code: "CONFLICT", message: "Already subscribed" });
      return { email };
    },
  }),
};
