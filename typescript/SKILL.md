---
name: typescript
description: Write and configure TypeScript 7. Load for .ts and .tsx files, tsconfig.json, type errors (TS2322, TS2345, TS7016 etc.), generics, utility types, Zod schemas, migrating from TypeScript 5 or 6 to 7, the native Go version (tsgo) or typescript-eslint.
---

# TypeScript

As of: **TypeScript 7.1.2**. Docs: https://www.typescriptlang.org/docs/

## TypeScript 7 in brief

- Since July 2026 the compiler has been rewritten in Go and is about ten times as fast. Language and error messages match 6.0.
- `tsc` works in parallel: `--checkers 8` (default 4), `--builders` for project references, `--singleThreaded` for comparison.
- Tools that need the old **compiler API** (e.g. typescript-eslint) do not run on 7 yet. In that case install both:

```json
{
  "devDependencies": {
    "typescript": "npm:@typescript/typescript6@^6.0.2",
    "@typescript/native": "npm:typescript@^7.0.2"
  }
}
```

`tsc` then checks with 7, `tsc6` is the old version.

## tsconfig

Many entries have been defaults since 6.0 and can go: `strict: true`, `module: esnext`, `target` = current ECMAScript.

**App with a bundler (Vite, Next, Astro):**

```json
{
  "compilerOptions": {
    "module": "esnext",
    "moduleResolution": "bundler",
    "lib": ["esnext", "dom"],
    "types": ["vite/client"],
    "jsx": "react-jsx",
    "noEmit": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "paths": {"@/*": ["./src/*"]}
  },
  "include": ["src"]
}
```

**Node.js running TypeScript directly:**

```json
{
  "compilerOptions": {
    "target": "esnext",
    "module": "nodenext",
    "types": ["node"],
    "noEmit": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "rewriteRelativeImportExtensions": true,
    "noUncheckedIndexedAccess": true
  }
}
```

**Library:** `module: nodenext`, `declaration: true`, `rootDir: "./src"`, `outDir: "./dist"`.

### Pitfalls since 6 and 7

| Missing or broken | Fix |
|---|---|
| `process`, `Buffer`, `describe` unknown | `types` is now `[]`: add `"types": ["node", "vitest/globals"]` |
| Output ends up in `dist/src/` | `rootDir` is now `.`: set `"rootDir": "./src"` |
| `baseUrl` is an error | remove it, write out the path in `paths`: `"./src/*"` |
| `moduleResolution: node` is an error | `bundler` or `nodenext` |
| `target: es5`, `module: amd/umd/system` are errors | raise them, otherwise let a bundler convert |
| `esModuleInterop: false` is an error | delete the line |
| `import x from "./a.json" assert {…}` | `with { type: "json" }` |
| `module Foo {}` | `namespace Foo {}` |
| `import "./style.css"` reports an error | types are missing: add `vite/client` or `declare module "*.css"` |
| `tsc file.ts` with an existing tsconfig | add `--ignoreConfig` |

## Types worth using

```ts
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: User[] };

function view(state: State): string {
  switch (state.status) {
    case "loading": return "Loading …";
    case "error": return state.message;
    case "success": return `${state.data.length} entries`;
    default: return state satisfies never; // reports missing cases
  }
}

const routes = {
  home: "/",
  user: "/user/:id",
} as const satisfies Record<string, `/${string}`>;
type RouteName = keyof typeof routes;
```

- Discriminated unions instead of many optional fields.
- `satisfies` checks without losing the exact type. `as` checks almost nothing and only postpones the error.
- `unknown` instead of `any`, then narrow. In `catch` the error is `unknown`: `if (error instanceof Error)`.
- Instead of `enum`: `const Role = { Admin: "admin", User: "user" } as const; type Role = (typeof Role)[keyof typeof Role];`
- `type` and `interface` are almost the same. Stick to one within a project, `interface` for extensible contracts.
- Write out the return type of exported functions, otherwise inference is enough.

## Narrowing

```ts
function isUser(value: unknown): value is User {
  return typeof value === "object" && value !== null && "id" in value;
}

function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value == null) throw new Error(`${name} is missing`);
}

const names = users.map((u) => u.nickname).filter((n) => n !== undefined); // string[]
```

## Generics

```ts
function pick<T, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((key) => [key, source[key]])) as Pick<T, K>;
}

function createStore<const T extends readonly string[]>(keys: T, initial: NoInfer<T[number]>) {
  return { keys, current: initial };
}
```

A type parameter that appears only once is unnecessary. Useful utility types: `Partial`, `Required`, `Pick`, `Omit`, `Record`, `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited`.

```ts
type Editable<T> = { -readonly [K in keyof T]: T[K] };
type Handlers<T> = { [K in keyof T & string as `on${Capitalize<K>}`]: (value: T[K]) => void };
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
```

## External data

Types do not exist at runtime. Validate everything from the network, forms, `JSON.parse` and environment variables, using **Zod 4**:

```ts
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
```

New compared to Zod 3: `z.email()`, `z.uuid()`, `z.url()` instead of `z.string().email()`, `z.strictObject()` instead of `.strict()`, `{ error: "…" }` instead of `{ message: "…" }`, `z.treeifyError()` instead of `.format()`.

## Common errors

| Code | Meaning | What to do |
|---|---|---|
| TS2322, TS2345 | type does not match | read the last line of the message, it states the actual difference |
| TS2532, TS18048 | possibly `undefined` | check or use `?.`, do not suppress with `!` |
| TS2339 | property does not exist | narrow the union first |
| TS7053 | indexing with an arbitrary string | `Record<string, X>` or `keyof typeof obj` |
| TS7016, TS2307 | no types or module missing | `npm i -D @types/x`, check the extension and `moduleResolution` |
| TS1484 | type imported without `type` | `import type { X }` or `import { type X }` |
| TS2589 | type nested too deeply | reduce recursion, name an intermediate type |

`@ts-expect-error` with a reason instead of `@ts-ignore`: it reports when the error is gone.

## New in the standard library

`Temporal`, `Map.getOrInsert` and `getOrInsertComputed` (with `lib: esnext`), iterator helpers, `RegExp.escape`, `Promise.try`. `dom` now includes `dom.iterable`. Custom path shortcuts in `package.json`: `"imports": {"#/*": "./src/*"}`.
