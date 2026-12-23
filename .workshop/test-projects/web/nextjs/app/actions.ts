// app/actions.ts
"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";
import {getSession,insertPost} from "@/lib/data";

const Input = z.object({ title: z.string().min(3).max(200) });

type FormState = { error?: string };

export async function createPost(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "Please sign in" };

  const input = Input.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Title is too short" };

  const post = await insertPost({ ...input.data, authorId: session.userId });
  updateTag("posts");
  redirect(`/blog/${post.slug}`);
}
