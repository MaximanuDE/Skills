---
name: astro
description: Astro 7 für schnelle Inhaltsseiten, Blogs, Dokumentationen und Shops. Laden bei .astro-Dateien, astro.config, Content Collections, Inseln mit client:-Direktiven, server:defer, Actions, astro:env, Sessions, View Transitions mit ClientRouter, Markdown und MDX oder beim Upgrade von Astro 4, 5 oder 6.
---

# Astro

Stand: **Astro 7.5.3**, Vite 8, Node ab 22.23.4 (nur gerade Versionen). Doku: https://docs.astro.build

Astro liefert HTML ohne JavaScript aus. Interaktive Teile werden einzeln als „Inseln“ dazugeschaltet.

## Was sich geändert hat

| Alt | Jetzt |
|---|---|
| `src/content/config.ts` mit `type: "content"` | `src/content.config.ts` mit `loader` |
| `post.slug`, `post.render()` | `post.id`, `render(post)` aus `astro:content` |
| `z` aus `astro:content` | `z` aus `astro/zod` (Zod 4) |
| `Astro.glob()` | `import.meta.glob()` oder Collection |
| `<ViewTransitions />` | `<ClientRouter />` |
| `output: "hybrid"` | entfernt, `static` ist Standard, einzelne Seiten mit `prerender = false` |
| `@astrojs/tailwind` | `@tailwindcss/vite` |
| `@astrojs/db` | entfernt, z. B. Drizzle benutzen |
| remark- und rehype-Plugins direkt | über `unified()` aus `@astrojs/markdown-remark` |

**Neu in 7:** Der Compiler ist in Rust geschrieben und streng. Nicht geschlossene Tags sind Fehler, falsches HTML wird nicht mehr repariert. Leerraum zwischen Elementen verschwindet wie in JSX: wo ein Leerzeichen nötig ist, `{" "}` schreiben. Markdown verarbeitet jetzt Sätteri. `src/fetch.ts` ist ein reservierter Dateiname.

Upgrade: `npx @astrojs/upgrade`.

## Aufbau

```
src/
├── pages/            Dateiname = Adresse, auch .md und API-Endpunkte .ts
├── layouts/
├── components/
├── content.config.ts
├── actions/index.ts
├── middleware.ts
└── assets/           Bilder, die optimiert werden
public/               unverändert ausgeliefert
```

```bash
npm create astro@latest
npx astro add react       # Integration samt Konfiguration
npx astro check           # Typen in .astro prüfen
```

## Komponente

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

- Der Teil zwischen `---` läuft auf dem Server oder beim Bauen, nie im Browser. `await` geht dort direkt.
- `<style>` gilt nur für diese Komponente. Global mit `<style is:global>`, Werte übergeben mit `<style define:vars={{ color }}>`.
- `class` statt `className`, kein `key`, kein `onClick`.
- `<script>` läuft im Browser, wird gebündelt und einmal je Seite geladen. Daten über `data-`Attribute hineinreichen.
- HTML aus Text: `<Fragment set:html={html} />`, nur mit vertrauenswürdigem Inhalt.

## Inseln

```astro
<Counter client:load />
<Comments client:visible />
<Search client:idle />
<Menu client:media="(max-width: 50em)" />
<Chart client:only="react" />
```

| Direktive | Wann JavaScript lädt |
|---|---|
| keine | nie, nur HTML |
| `client:load` | sofort |
| `client:idle` | wenn der Browser Zeit hat |
| `client:visible` | beim Hineinscrollen |
| `client:media` | wenn die Bedingung passt |
| `client:only` | sofort, ohne HTML vom Server |

Mit `client:visible` oder `client:idle` anfangen. Props müssen serialisierbar sein. Zustand zwischen Inseln teilen: `nanostores`.

**Server-Inseln** laden persönliche Teile nach, während die Seite selbst zwischengespeichert bleibt:

```astro
<Avatar server:defer>
  <div slot="fallback">…</div>
</Avatar>
```

Dafür ist ein Adapter nötig.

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
  <p>von {author.data.name}</p>
  <Content />
</Layout>
```

- `getCollection` sortiert nicht. Selbst sortieren: `posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf())`.
- Nach Schemaänderungen `npx astro sync`, damit die Typen stimmen.
- Eigene Quelle: Loader als Funktion, die eine Liste mit `id` zurückgibt.
- **Live Collections** fragen bei jeder Anfrage ab statt beim Bauen: `src/live.config.ts`, `defineLiveCollection`, Loader mit `loadCollection` und `loadEntry`, Zugriff mit `getLiveCollection` und `getLiveEntry`. Beide liefern auch `error`.

## Vorab oder bei Anfrage

Standard ist statisch. Für eine Seite auf Anfrage: Adapter einrichten (`npx astro add node`, `vercel`, `netlify`, `cloudflare`) und in die Seite `export const prerender = false;`. Mit `output: "server"` ist es umgekehrt.

Erst dann gibt es `Astro.request`, `Astro.cookies`, `Astro.session` und `Astro.redirect()` zur Laufzeit.

```ts
// src/pages/api/hello.ts
import type { APIRoute } from "astro";
export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json();
  return Response.json({ received: body });
};
```

### Zwischenspeicher für Antworten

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

In der Seite: `Astro.cache.set({ maxAge: 300, swr: 60, tags: ["blog"] })`. Netlify, Vercel und Cloudflare bringen eigene Anbieter mit, z. B. `@astrojs/netlify/cache`.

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
      if (await exists(email)) throw new ActionError({ code: "CONFLICT", message: "Schon angemeldet" });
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
  <button>Anmelden</button>
</form>
{result && !result.error && <p>Danke!</p>}
{result?.error && <p role="alert">{result.error.message}</p>}
```

Im Browser: `const { data, error } = await actions.subscribe(formData)`. Actions sind öffentliche Endpunkte: Anmeldung in jedem Handler prüfen, der zweite Parameter `context` enthält `locals`, `cookies` und `session`.

## Umgebungsvariablen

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

`import { API_KEY } from "astro:env/server"`, `import { SITE_NAME } from "astro:env/client"`. Beides ist typisiert und wird beim Start geprüft.

## Bilder und Schriften

```astro
---
import { Image, Font } from "astro:assets";
import hero from "../assets/hero.jpg";
---
<Font cssVariable="--font-inter" preload />
<Image src={hero} alt="Blick auf den See" layout="constrained" priority />
```

- Bilder aus `src/` werden optimiert, aus `public/` nicht. Fremde Adressen in `image.domains` oder `image.remotePatterns` erlauben.
- Schriften in der Konfiguration: `fonts: [{ provider: fontProviders.google(), name: "Inter", cssVariable: "--font-inter" }]`.

## Übergänge, Middleware, Sessions

- `<ClientRouter />` aus `astro:transitions` in den `<head>`. Elemente verbinden mit `transition:name`, behalten mit `transition:persist`. Skripte, die nach jedem Wechsel laufen sollen: auf `astro:page-load` hören.
- Reichen Übergänge ohne Zustand, genügt CSS: `@view-transition { navigation: auto; }`.
- Middleware: `export const onRequest = defineMiddleware(async (context, next) => { context.locals.user = …; return next(); })`. Typ in `src/env.d.ts` unter `App.Locals`.
- Session: `await Astro.session?.get("cart")`, `Astro.session?.set("cart", cart)`.

## Fehler

| Problem | Ursache |
|---|---|
| Knopf reagiert nicht | `client:`-Direktive fehlt |
| `document is not defined` | Browser-Code im Kopfteil, gehört in `<script>` oder `client:only` |
| Wörter kleben zusammen | `{" "}` einfügen |
| `getStaticPaths` required | dynamische Route ist statisch: Funktion ergänzen oder `prerender = false` |
| Skript läuft nach Seitenwechsel nicht | Event `astro:page-load` benutzen |
