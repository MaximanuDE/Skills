import {getPost} from "@/lib/data";
// app/api/posts/[id]/route.ts
export async function GET(_request: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  const post = await getPost(id);
  return post ? Response.json(post) : Response.json({ error: "Nicht gefunden" }, { status: 404 });
}
