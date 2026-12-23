// src/pages/api/hello.ts
import type { APIRoute } from "astro";
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();
  return Response.json({ received: body });
};
