---
name: nextjs
description: Next.js 16 mit App Router, Cache Components und Turbopack. Laden bei next.config, app/-Ordnern, page.tsx, layout.tsx, route.ts, proxy.ts oder middleware.ts, "use cache", cacheLife, revalidateTag, Server Actions, params und searchParams, next/image, Metadata oder beim Upgrade von Next.js 13 bis 15.
---

# Next.js

Stand: **Next.js 16.5.3**, React 19.3, Node ab 20.9. Doku: https://nextjs.org/docs

Dieser Skill gilt für den **App Router**. Bei React-Fragen zusätzlich den Skill `react` laden.

## Was ältere Anleitungen falsch machen

| Alt (13 bis 15) | Next.js 16 |
|---|---|
| `params.slug` | `(await params).slug`, ebenso `searchParams`, `cookies()`, `headers()`, `draftMode()` |
| `middleware.ts` | `proxy.ts` mit `export function proxy` |
| `export const revalidate`, `dynamic`, `fetchCache` | `"use cache"` mit `cacheLife` (bei `cacheComponents: true`) |
| `unstable_cache` | `"use cache"` |
| `revalidateTag("x")` | `revalidateTag("x", "max")`, in Actions meist `updateTag("x")` |
| `experimental.ppr`, `dynamicIO` | `cacheComponents: true` |
| `next lint` | ESLint oder Biome direkt aufrufen |
| `images.domains` | `images.remotePatterns` |
| Webpack | Turbopack ist Standard, zurück mit `--webpack` |
| `serverRuntimeConfig`, AMP | entfernt, Umgebungsvariablen benutzen |

Upgrade: `npx @next/codemod@canary upgrade latest`. Eine eigene `webpack`-Konfiguration lässt `next build` abbrechen, bis sie entfernt oder `--webpack` gesetzt ist.

## Einrichten

```bash
npx create-next-app@latest
```

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true, // braucht babel-plugin-react-compiler
  images: { remotePatterns: [new URL("https://images.example.com/**")] },
};

export default nextConfig;
```

In bestehenden Projekten **zuerst nachsehen, ob `cacheComponents` an ist**: davon hängt ab, welches Cache-Modell gilt.

## Dateien

| Datei in `app/` | Aufgabe |
|---|---|
| `page.tsx` | Seite zur Adresse |
| `layout.tsx` | bleibt beim Navigieren erhalten, oberstes enthält `<html>` und `<body>` |
| `template.tsx` | wie Layout, wird jedes Mal neu erzeugt |
| `loading.tsx` | Ladeansicht (Suspense) |
| `error.tsx` | Fehleransicht, muss `"use client"` sein |
| `not-found.tsx` | 404, ausgelöst durch `notFound()` |
| `route.ts` | API-Endpunkt, nicht neben `page.tsx` |
| `default.tsx` | Pflicht für jeden parallelen Slot `@name` |

Ordner: `[slug]` ein Teil, `[...slug]` mehrere, `[[...slug]]` auch keiner, `(gruppe)` ohne Einfluss auf die Adresse, `_privat` keine Route, `@slot` parallel, `(.)foto` abgefangene Route.

## Seite

```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateStaticParams() {
  return (await getPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return { title: post?.title, openGraph: { images: post ? [post.cover] : [] } };
}

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <Suspense fallback={<p>Kommentare laden …</p>}>
        <Comments slug={slug} />
      </Suspense>
    </article>
  );
}
```

`PageProps`, `LayoutProps` und `RouteContext` sind globale Typen, erzeugt von `next dev`, `next build` oder `next typegen`.
In Client Components: `use(params)` oder `useParams()`, `useSearchParams()` (in `<Suspense>`), `useRouter()` aus `next/navigation`.

## Cache Components

Mit `cacheComponents: true` wird nichts von selbst zwischengespeichert. Jede Datenquelle ist eins von beiden:

1. **Zwischengespeichert** mit `"use cache"`: Teil der vorab erzeugten Seite.
2. **Zur Laufzeit** in `<Suspense>`: wird nachgeliefert.

Fehlt beides, meldet Next.js einen Fehler („blocking route“).

```tsx
import { cacheLife, cacheTag } from "next/cache";

export async function getPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post-${slug}`);
  return db.query.posts.findFirst({ where: (p, { eq }) => eq(p.slug, slug) });
}
```

- `"use cache"` steht am Anfang einer Datei, Komponente oder `async`-Funktion. Argumente gehören automatisch zum Schlüssel.
- Darin sind `cookies()`, `headers()` und `searchParams` verboten: vorher lesen und als Argument übergeben. Alternative für nutzerbezogene Daten: `"use cache: private"`. Für gemeinsamen Speicher über Server hinweg: `"use cache: remote"`.
- Argumente und Rückgabe müssen serialisierbar sein. `children` darf man durchreichen.
- Für Zufall oder aktuelle Zeit zur Laufzeit vorher `await connection()` aus `next/server` aufrufen, innerhalb von `<Suspense>`.

| `cacheLife` | Client | Neu prüfen | Verfällt |
|---|---|---|---|
| `seconds` | 30 s | 1 s | 1 min |
| `minutes` | 5 min | 1 min | 1 h |
| `hours` | 5 min | 1 h | 1 Tag |
| `days` | 5 min | 1 Tag | 1 Woche |
| `weeks` | 5 min | 1 Woche | 30 Tage |
| `max` | 5 min | 30 Tage | 1 Jahr |
| ohne Angabe | 5 min | 15 min | nie |

### Aktualisieren

| Funktion | Wo | Wirkung |
|---|---|---|
| `updateTag("posts")` | nur Server Actions | sofort, der Nutzer sieht seine Änderung |
| `revalidateTag("posts", "max")` | Actions und Route Handler | alte Fassung noch einmal zeigen, im Hintergrund erneuern |
| `revalidatePath("/blog")` | beide | alles unter einer Adresse |
| `refresh()` | Server Actions | nur nicht zwischengespeicherte Teile neu laden |

Ohne `cacheComponents` gilt das alte Modell: `fetch(url, { next: { revalidate: 60, tags: ["x"] } })`, `export const dynamic`. `fetch` ist seit 15 auch dort nicht mehr von selbst zwischengespeichert.

## Server Actions

```ts
// app/actions.ts
"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import * as z from "zod";

const Input = z.object({ title: z.string().min(3).max(200) });

type FormState = { error?: string };

export async function createPost(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return { error: "Bitte anmelden" };

  const input = Input.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Titel ist zu kurz" };

  const post = await insertPost({ ...input.data, authorId: session.userId });
  updateTag("posts");
  redirect(`/blog/${post.slug}`);
}
```

- Jede Action ist ein öffentlicher Endpunkt. **Anmeldung, Berechtigung und Eingaben in jeder Action prüfen**, nicht nur auf der Seite oder in `proxy.ts`.
- `redirect()` und `notFound()` arbeiten mit Exceptions: nicht in `try` einschließen.
- Im Formular mit `useActionState(createPost, {})` verwenden.
- Daten **lesen** gehört in Server Components, nicht in Actions.

## Route Handler

```ts
// app/api/posts/[id]/route.ts
export async function GET(_request: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  const post = await getPost(id);
  return post ? Response.json(post) : Response.json({ error: "Nicht gefunden" }, { status: 404 });
}
```

Für Webhooks, mobile Apps und fremde Clients. Eigene Seiten lesen direkt aus der Datenbank statt über die eigene API.

## proxy.ts

```ts
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.has("session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = { matcher: ["/dashboard/:path*"] };
```

Läuft nur mit der Node-Laufzeit. Wer die Edge-Laufzeit braucht, bleibt vorerst bei `middleware.ts`. Nur für schnelle Umleitungen: die echte Prüfung gehört an die Daten.

## Client Components

- `"use client"` so weit unten wie möglich. Eine Seite bleibt Server Component und bindet kleine interaktive Teile ein.
- Geheimes schützen: `import "server-only"` in Dateien mit Datenbank oder Schlüsseln.
- Nur Variablen mit `NEXT_PUBLIC_` erreichen den Browser, fest eingebaut beim Build.

## Bilder, Schriften, Metadaten

```tsx
import Image from "next/image";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

<Image src="/hero.jpg" alt="Blick auf den See" width={1200} height={600} preload sizes="100vw" />;
```

- `sizes` angeben, sobald das Bild nicht volle Breite hat. `fill` braucht ein Elternteil mit `position: relative`.
- Lokale Bilder mit `?v=1` müssen in `images.localPatterns` mit `search` erlaubt werden.
- `metadata` oder `generateMetadata` nur in Server Components. `metadataBase` im obersten Layout setzen.
- Besondere Dateien: `opengraph-image.tsx`, `sitemap.ts`, `robots.ts`, `icon.svg`, `manifest.ts`.

## Navigation

`<Link href="/x">` lädt vor. Nach Aktionen `router.push`. Aktiver Link: `usePathname()` in einer kleinen Client Component.

## Betrieb

- Selbst hosten: `output: "standalone"`, dann `node .next/standalone/server.js`. Bei mehreren Servern gemeinsamen Cache-Handler einrichten.
- Rein statisch: `output: "export"`, ohne Actions und ohne Bildoptimierung.
- Fehlerüberwachung: `instrumentation.ts` mit `register` und `onRequestError`.

## Fehler

| Meldung | Lösung |
|---|---|
| `params` should be awaited | `await params` |
| Uncached data was accessed outside of `<Suspense>` | `"use cache"` oder `<Suspense>` |
| Event handlers cannot be passed to Client Component props | `"use client"` in die Komponente mit dem Handler |
| Functions cannot be passed directly | Server Action daraus machen oder im Client definieren |
| Hydration failed | Skill `react`, Abschnitt Fehler |
| Änderung erscheint nicht | `updateTag` vergessen oder Tag falsch geschrieben |
