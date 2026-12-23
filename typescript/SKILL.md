---
name: typescript
description: TypeScript 7 schreiben und einrichten. Laden bei .ts- und .tsx-Dateien, tsconfig.json, Typfehlern (TS2322, TS2345, TS7016 usw.), Generics, Utility Types, Zod-Schemas, dem Umstieg von TypeScript 5 oder 6 auf 7, der nativen Go-Version (tsgo) oder typescript-eslint.
---

# TypeScript

Stand: **TypeScript 7.1.2**. Doku: https://www.typescriptlang.org/docs/

## TypeScript 7 in Kürze

- Seit Juli 2026 ist der Compiler in Go neu geschrieben und etwa zehnmal so schnell. Sprache und Fehlermeldungen entsprechen 6.0.
- `tsc` arbeitet parallel: `--checkers 8` (Standard 4), `--builders` für Projektverweise, `--singleThreaded` zum Vergleichen.
- Werkzeuge, die die alte **Compiler-API** brauchen (z. B. typescript-eslint), laufen noch nicht auf 7. Dann beide installieren:

```json
{
  "devDependencies": {
    "typescript": "npm:@typescript/typescript6@^6.0.2",
    "@typescript/native": "npm:typescript@^7.0.2"
  }
}
```

`tsc` prüft dann mit 7, `tsc6` ist die alte Fassung.

## tsconfig

Viele Einträge sind seit 6.0 Standard und können weg: `strict: true`, `module: esnext`, `target` = aktuelles ECMAScript.

**App mit Bundler (Vite, Next, Astro):**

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

**Node.js, das TypeScript direkt ausführt:**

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

**Bibliothek:** `module: nodenext`, `declaration: true`, `rootDir: "./src"`, `outDir: "./dist"`.

### Stolpersteine seit 6 und 7

| Fehlt oder bricht | Lösung |
|---|---|
| `process`, `Buffer`, `describe` unbekannt | `types` ist jetzt `[]`: `"types": ["node", "vitest/globals"]` eintragen |
| Ausgabe landet in `dist/src/` | `rootDir` ist jetzt `.`: `"rootDir": "./src"` setzen |
| `baseUrl` ist ein Fehler | entfernen, Pfad in `paths` ausschreiben: `"./src/*"` |
| `moduleResolution: node` ist ein Fehler | `bundler` oder `nodenext` |
| `target: es5`, `module: amd/umd/system` sind Fehler | anheben, sonst Bundler umwandeln lassen |
| `esModuleInterop: false` ist ein Fehler | Zeile löschen |
| `import x from "./a.json" assert {…}` | `with { type: "json" }` |
| `module Foo {}` | `namespace Foo {}` |
| `import "./style.css"` meldet Fehler | Typen fehlen: `vite/client` eintragen oder `declare module "*.css"` |
| `tsc datei.ts` mit vorhandener tsconfig | `--ignoreConfig` ergänzen |

## Typen, die sich lohnen

```ts
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: User[] };

function view(state: State): string {
  switch (state.status) {
    case "loading": return "Lädt …";
    case "error": return state.message;
    case "success": return `${state.data.length} Einträge`;
    default: return state satisfies never; // meldet fehlende Fälle
  }
}

const routes = {
  home: "/",
  user: "/user/:id",
} as const satisfies Record<string, `/${string}`>;
type RouteName = keyof typeof routes;
```

- Unterscheidbare Unions statt vieler freiwilliger Felder.
- `satisfies` prüft, ohne den genauen Typ zu verlieren. `as` prüft fast nichts und verschiebt den Fehler nur.
- `unknown` statt `any`, dann eingrenzen. In `catch` ist der Fehler `unknown`: `if (error instanceof Error)`.
- Statt `enum`: `const Role = { Admin: "admin", User: "user" } as const; type Role = (typeof Role)[keyof typeof Role];`
- `type` und `interface` sind fast gleich. Im Projekt bei einem bleiben, `interface` für erweiterbare Verträge.
- Rückgabetyp bei exportierten Funktionen hinschreiben, sonst reicht die Ableitung.

## Eingrenzen

```ts
function isUser(value: unknown): value is User {
  return typeof value === "object" && value !== null && "id" in value;
}

function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value == null) throw new Error(`${name} fehlt`);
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

Ein Typparameter, der nur einmal vorkommt, ist überflüssig. Nützliche Hilfstypen: `Partial`, `Required`, `Pick`, `Omit`, `Record`, `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited`.

```ts
type Editable<T> = { -readonly [K in keyof T]: T[K] };
type Handlers<T> = { [K in keyof T & string as `on${Capitalize<K>}`]: (value: T[K]) => void };
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
```

## Daten von außen

Typen existieren zur Laufzeit nicht. Alles aus Netz, Formularen, `JSON.parse` und Umgebungsvariablen prüfen, mit **Zod 4**:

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

Neu gegenüber Zod 3: `z.email()`, `z.uuid()`, `z.url()` statt `z.string().email()`, `z.strictObject()` statt `.strict()`, `{ error: "…" }` statt `{ message: "…" }`, `z.treeifyError()` statt `.format()`.

## Häufige Fehler

| Code | Bedeutung | Vorgehen |
|---|---|---|
| TS2322, TS2345 | Typ passt nicht | letzte Zeile der Meldung lesen, dort steht der eigentliche Unterschied |
| TS2532, TS18048 | vielleicht `undefined` | prüfen oder `?.`, nicht mit `!` unterdrücken |
| TS2339 | Eigenschaft gibt es nicht | Union zuerst eingrenzen |
| TS7053 | Index mit beliebigem Text | `Record<string, X>` oder `keyof typeof obj` |
| TS7016, TS2307 | keine Typen oder Modul fehlt | `npm i -D @types/x`, Endung und `moduleResolution` prüfen |
| TS1484 | Typ ohne `type` importiert | `import type { X }` oder `import { type X }` |
| TS2589 | Typ zu tief verschachtelt | Rekursion verringern, Zwischentyp benennen |

`@ts-expect-error` mit Begründung statt `@ts-ignore`: es meldet sich, wenn der Fehler weg ist.

## Neu in der Standardbibliothek

`Temporal`, `Map.getOrInsert` und `getOrInsertComputed` (mit `lib: esnext`), Iterator-Helfer, `RegExp.escape`, `Promise.try`. `dom` enthält jetzt `dom.iterable`. Eigene Kurzpfade in `package.json`: `"imports": {"#/*": "./src/*"}`.
