---
name: astro
description: Astro 7 for fast content sites, blogs, documentation and shops. Load for .astro files, astro.config, content collections, islands with client:* directives, server:defer, Actions, astro:env, sessions, view transitions with ClientRouter, Markdown and MDX, or when upgrading from Astro 4, 5 or 6.
---

# Astro

As of: **Astro 7.5.3**, Vite 8, Node 22.23.4 or later (even-numbered versions only). Docs: https://docs.astro.build

Astro ships HTML without JavaScript. Interactive parts are added individually as "islands".

## What has changed

| Old | Now |
|---|---|
| `src/content/config.ts` with `type: "content"` | `src/content.config.ts` with `loader` |
| `post.slug`, `post.render()` | `post.id`, `render(post)` from `astro:content` |
| `z` from `astro:content` | `z` from `astro/zod` (Zod 4) |
| `Astro.glob()` | `import.meta.glob()` or a collection |
| `<ViewTransitions />` | `<ClientRouter />` |
| `output: "hybrid"` | removed, `static` is the default, individual pages with `prerender = false` |
| `@astrojs/tailwind` | `@tailwindcss/vite` |
| `@astrojs/db` | removed, use e.g. Drizzle |
| remark and rehype plugins directly | via `unified()` from `@astrojs/markdown-remark` |

**New in 7:** The compiler is written in Rust and strict. Unclosed tags are errors, and invalid HTML is no longer repaired. Whitespace between elements disappears as in JSX: where a space is needed, write `{" "}`. Markdown is now processed by Sätteri. `src/fetch.ts` is a reserved file name.

Upgrade: `npx @astrojs/upgrade`.

## Structure

```
src/
├── pages/            file name = URL, also .md and API endpoints .ts
├── layouts/
├── components/
├── content.config.ts
├── actions/index.ts
├── middleware.ts
└── assets/           images that get optimized
public/               served unchanged
```

```bash
npm create astro@latest
npx astro add react       # integration including configuration
npx astro check           # check types in .astro files
```

## Component

```astro
---
interface Props {
  title: string;
  tags?: string[];
}
const { title, tags = [] } = Astro.props;
---
<article class:list={["card", { empty: tags.length === 0 }]}>
  <h2>{title}</h2>
  <slot />
  {tags.length > 0 && (
    <ul>
      {tags.map((tag) => <li>{tag}</li>)}
    </ul>
  )}
  <slot name="footer" />
</article>

<style>
  .card { padding: 1rem; }
</style>
```

- The part between the `---` fences runs on the server or at build time, never in the browser. `await` works there directly.
- `<style>` applies only to this component. Use `<style is:global>` for global styles, pass values with `<style define:vars={{ color }}>`.
- `class` instead of `className`, no `key`, no `onClick`.
- `<script>` runs in the browser, is bundled and loaded once per page. Pass data in via `data-` attributes.
- HTML from a string: `<Fragment set:html={html} />`, only with trusted content.

## Islands

```astro
<Counter client:load />
<Comments client:visible />
<Search client:idle />
<Menu client:media="(max-width: 50em)" />
<Chart client:only="react" />
```

| Directive | When JavaScript loads |
|---|---|
| none | never, HTML only |
| `client:load` | immediately |
| `client:idle` | when the browser is idle |
| `client:visible` | when scrolled into view |
| `client:media` | when the condition matches |
| `client:only` | immediately, without HTML from the server |

Start with `client:visible` or `client:idle`. Props must be serializable. To share state between islands: `nanostores`.

**Server islands** load personalized parts later while the page itself stays cached:

```astro
<Avatar server:defer>
  <div slot="fallback">…</div>
</Avatar>
```

This requires an adapter.

## Content Collections

```ts
// src/content.config.ts
import { defineCollection, reference } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      draft: z.boolean().default(false),
      cover: image().optional(),
      author: reference("authors"),
    }),
});

const authors = defineCollection({
  loader: file("src/data/authors.json"),
  schema: z.object({ name: z.string() }),
});

export const collections = { blog, authors };
```

```astro
---
// src/pages/blog/[id].astro
import { getCollection, getEntry, render } from "astro:content";
import Layout from "../../layouts/Layout.astro";

export async function getStaticPaths() {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content, headings } = await render(post);
const author = await getEntry(post.data.author);
---
<Layout title={post.data.title}>
  <h1>{post.data.title}</h1>
  <p>by {author.data.name}</p>
  <Content />
</Layout>
```

- `getCollection` does not sort. Sort yourself: `posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())`.
- After schema changes run `npx astro sync` so the types are correct.
- Custom source: a loader as a function that returns a list with `id`.
- **Live collections** query on every request instead of at build time: `src/live.config.ts`, `defineLiveCollection`, a loader with `loadCollection` and `loadEntry`, access with `getLiveCollection` and `getLiveEntry`. Both also return `error`.

## Prerendered or on demand

The default is static. For an on-demand page: set up an adapter (`npx astro add node`, `vercel`, `netlify`, `cloudflare`) and put `export const prerender = false;` in the page. With `output: "server"` it is the other way around.

Only then are `Astro.request`, `Astro.cookies`, `Astro.session` and `Astro.redirect()` available at runtime.

```ts
// src/pages/api/hello.ts
import type { APIRoute } from "astro";
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();
  return Response.json({ received: body });
};
```

### Response caching

```js
// astro.config.mjs
import node from "@astrojs/node";
import { defineConfig, memoryCache } from "astro/config";

export default defineConfig({
  adapter: node({ mode: "standalone" }),
  cache: { provider: memoryCache() },
  routeRules: { "/blog/[...path]": { maxAge: 300, swr: 60 } },
});
```

In the page: `Astro.cache.set({ maxAge: 300, swr: 60, tags: ["blog"] })`. Netlify, Vercel and Cloudflare come with their own providers, e.g. `@astrojs/netlify/cache`.

## Actions

```ts
// src/actions/index.ts
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";

export const server = {
  subscribe: defineAction({
    accept: "form",
    input: z.object({ email: z.email() }),
    handler: async ({ email }) => {
      if (await exists(email)) throw new ActionError({ code: "CONFLICT", message: "Already subscribed" });
      return { email };
    },
  }),
};
```

```astro
---
import { actions } from "astro:actions";
export const prerender = false;
const result = Astro.getActionResult(actions.subscribe);
---
<form method="POST" action={actions.subscribe}>
  <input type="email" name="email" required />
  <button>Subscribe</button>
</form>
{result && !result.error && <p>Thank you!</p>}
{result?.error && <p role="alert">{result.error.message}</p>}
```

In the browser: `const { data, error } = await actions.subscribe(formData)`. Actions are public endpoints: check authentication in every handler, the second parameter `context` contains `locals`, `cookies` and `session`.

## Environment variables

```js
// astro.config.mjs
import { defineConfig, envField } from "astro/config";

export default defineConfig({
  env: {
    schema: {
      API_KEY: envField.string({ context: "server", access: "secret" }),
      SITE_NAME: envField.string({ context: "client", access: "public", default: "Demo" }),
    },
  },
});
```

`import { API_KEY } from "astro:env/server"`, `import { SITE_NAME } from "astro:env/client"`. Both are typed and validated at startup.

## Images and fonts

```astro
---
import { Image, Font } from "astro:assets";
import hero from "../assets/hero.jpg";
---
<Font cssVariable="--font-inter" preload />
<Image src={hero} alt="View of the lake" layout="constrained" priority />
```

- Images from `src/` are optimized, those from `public/` are not. Allow external URLs in `image.domains` or `image.remotePatterns`.
- Fonts in the configuration: `fonts: [{ provider: fontProviders.google(), name: "Inter", cssVariable: "--font-inter" }]`.

## Transitions, middleware, sessions

- Put `<ClientRouter />` from `astro:transitions` in the `<head>`. Link elements with `transition:name`, keep them with `transition:persist`. For scripts that should run after every navigation: listen for `astro:page-load`.
- If transitions without state are enough, CSS will do: `@view-transition { navigation: auto; }`.
- Middleware: `export const onRequest = defineMiddleware(async (context, next) => { context.locals.user = …; return next(); })`. Type in `src/env.d.ts` under `App.Locals`.
- Session: `await Astro.session?.get("cart")`, `Astro.session?.set("cart", cart)`.

## Errors

| Problem | Cause |
|---|---|
| Button does not respond | `client:` directive is missing |
| `document is not defined` | browser code in the frontmatter, belongs in `<script>` or `client:only` |
| Words run together | insert `{" "}` |
| `getStaticPaths` required | dynamic route is static: add the function or `prerender = false` |
| Script does not run after navigation | use the `astro:page-load` event |
