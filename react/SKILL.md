---
name: react
description: React 19 mit Hooks, Actions, Suspense, React Compiler und View Transitions, Stand 19.3. Laden bei React-Komponenten in .jsx oder .tsx, useState, useEffect, useActionState, useOptimistic, use, Server Components, Formularen, Kontext, Leistung oder Fehlern wie „Too many re-renders“ und Hydration-Fehlern.
---

# React

Stand: **React 19.3.1**, React Compiler 1.0. Doku: https://react.dev

Mit Next.js zusätzlich den Skill `nextjs` laden. Neues Projekt ohne Framework: `npm create vite@latest` mit Vorlage `react-ts`. Create React App ist eingestellt.

## Was sich mit 19 geändert hat

| Früher | Jetzt |
|---|---|
| `forwardRef` | `ref` ist eine normale Prop |
| `<Ctx.Provider value>` | `<Ctx value>` |
| `useContext(Ctx)` | geht weiter, `use(Ctx)` darf auch in Bedingungen stehen |
| Laden im `useEffect` | Server Component, `use(promise)` oder TanStack Query |
| `isLoading` und `error` von Hand | `useActionState`, `<form action={…}>` |
| `useMemo`, `useCallback`, `memo` überall | React Compiler |
| react-helmet | `<title>` und `<meta>` direkt in der Komponente |
| `propTypes`, `defaultProps` | TypeScript, Vorgabewerte in der Funktion |
| `ReactDOM.render` | `createRoot(el).render(<App />)` |

- **19.2:** `<Activity>`, `useEffectEvent`, `cacheSignal`.
- **19.3:** `<ViewTransition>` ist stabil, Refs an Fragmenten, `browser()` aus `react-dom`.

## Regeln

1. Komponenten sind **rein**: beim Rendern nichts verändern, kein `Math.random()`, kein `Date.now()`, kein Lesen von `ref.current`.
2. Hooks nur auf oberster Ebene, nie nach einem frühen `return`. Ausnahme: `use`.
3. Zustand nie direkt ändern: `setItems([...items, item])`, nicht `items.push(item)`.
4. `key` ist eine stabile ID aus den Daten, nicht der Index.

`eslint-plugin-react-hooks` prüft das. Meldungen nicht abschalten, sondern Ursache beheben.

## Zustand

```tsx
const [count, setCount] = useState(0);
setCount((c) => c + 1);                        // hängt vom alten Wert ab
const [data] = useState(() => expensiveInit()); // nur einmal rechnen
```

- **Nichts doppelt speichern.** Was sich berechnen lässt, beim Rendern berechnen: `const visible = items.filter(…)`.
- Zustand so nah wie möglich an der Verwendung. Braucht ihn eine Schwester, zum gemeinsamen Elternteil heben.
- Zustand zurücksetzen: der Komponente einen anderen `key` geben, z. B. `<Profile key={userId} />`.
- Viele zusammenhängende Felder: `useReducer`.
- Filter, Seite und Suche gehören in die URL, Serverdaten in einen Cache (Framework oder TanStack Query), nicht in globalen Zustand.

## Effekte sind die Ausnahme

Ein Effekt verbindet mit etwas **außerhalb** von React: Abo, Timer, fremde Bibliothek.

| Aufgabe | Statt Effekt |
|---|---|
| Wert aus Props ableiten | beim Rendern rechnen |
| auf Klick reagieren | im Event-Handler |
| Zustand bei neuer Prop leeren | `key` ändern |
| Daten laden | Server Component, `use`, TanStack Query |
| Fremden Speicher lesen | `useSyncExternalStore` |

```tsx
function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => notify("Verbunden", theme)); // liest immer das aktuelle theme

  useEffect(() => {
    const connection = connect(roomId);
    connection.on("connected", () => onConnected());
    return () => connection.disconnect();
  }, [roomId]);

  return <h1>{roomId}</h1>;
}
```

Im Strict Mode läuft jeder Effekt bei der Entwicklung zweimal. Stört das, fehlt das Aufräumen.

## Formulare und Actions

```tsx
import { useActionState, useOptimistic } from "react";
import { useFormStatus } from "react-dom";

type FormState = { error?: string };

function SubmitButton() {
  const { pending } = useFormStatus(); // nur unterhalb des Formulars
  return <button disabled={pending}>{pending ? "Speichert …" : "Speichern"}</button>;
}

function NameForm({ save }: { save: (name: string) => Promise<string | null> }) {
  const [state, formAction] = useActionState(async (_prev: FormState, form: FormData): Promise<FormState> => {
    const error = await save(String(form.get("name")));
    return error ? { error } : {};
  }, {});

  return (
    <form action={formAction}>
      <label>Name <input name="name" required /></label>
      <SubmitButton />
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}

function Like({ likes, like }: { likes: number; like: () => Promise<void> }) {
  const [optimistic, addLike] = useOptimistic(likes, (n: number) => n + 1);
  return (
    <form action={async () => { addLike(null); await like(); }}>
      <button>{optimistic} Likes</button>
    </form>
  );
}
```

- Erwartete Fehler als Zustand **zurückgeben**, unerwartete werfen: sie landen in der Error Boundary.
- Unkontrollierte Felder leert React nach erfolgreicher Action. Soll die Eingabe bleiben, sie mit zurückgeben und als `defaultValue` setzen.

## Laden mit Suspense

```tsx
import { Suspense, use } from "react";

function Comments({ promise }: { promise: Promise<Comment[]> }) {
  const comments = use(promise);
  return <ul>{comments.map((c) => <li key={c.id}>{c.text}</li>)}</ul>;
}

<ErrorBoundary fallback={<p>Fehler beim Laden</p>}>
  <Suspense fallback={<Skeleton />}>
    <Comments promise={commentsPromise} />
  </Suspense>
</ErrorBoundary>;
```

Das Promise darf **nicht** beim Rendern der Client-Komponente entstehen, sonst lädt es endlos neu. Es kommt vom Server, aus einem Cache oder aus einem Event. `ErrorBoundary` liefert das Paket `react-error-boundary`.

Dringend und nicht dringend trennen:

```tsx
const [isPending, startTransition] = useTransition();
startTransition(() => setTab("posts")); // alte Ansicht bleibt bedienbar
const deferred = useDeferredValue(query); // langsame Liste hinkt nach, Eingabe bleibt flüssig
```

## Verstecken und Übergänge

```tsx
<Activity mode={tab === "chat" ? "visible" : "hidden"}>
  <Chat />
</Activity>

<ViewTransition>
  {open && <Panel />}
</ViewTransition>
```

- `<Activity>` behält Zustand und Eingaben, beendet aber die Effekte, solange es versteckt ist.
- `<ViewTransition>` animiert nur Änderungen aus Transition, Suspense oder `useDeferredValue`. Ein gewöhnliches `setState` animiert nicht. Gemeinsame Elemente über `name`, Aussehen über CSS (`::view-transition-old(…)`), Art der Navigation mit `addTransitionType("forward")`.

## Server und Client Components

Nur mit Framework (Next.js, React Router, Waku):

- Komponenten laufen standardmäßig auf dem Server: `async`, Datenbankzugriff, kein Zustand, keine Events.
- `"use client"` an den Dateianfang setzt die Grenze: ab dort gehört alles Importierte zum Client. Möglichst weit unten im Baum setzen.
- Server Components in Client Components als `children` hineinreichen, nicht importieren.
- Übergebbar sind einfache Werte, Objekte, `Date`, `Map`, Promises und Server Functions. Normale Funktionen nicht.
- `"use server"` markiert Funktionen, die der Client aufruft. Das sind **öffentliche Endpunkte**: Anmeldung und Eingaben jedes Mal prüfen.

## Kontext

```tsx
const ThemeContext = createContext<Theme | null>(null);

export function useTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("useTheme braucht <ThemeContext>");
  return theme;
}
```

Kontext eignet sich für selten wechselnde Werte wie Theme oder Nutzer. Für häufige Änderungen Zustand oder Zustand-Bibliothek (Zustand, Jotai).

## Leistung

1. React Compiler einschalten (`babel-plugin-react-compiler`, in Next.js `reactCompiler: true`). Er merkt sich Ergebnisse selbst. Neue `useMemo` und `useCallback` sind dann fast nie nötig.
2. Mit dem Profiler der React DevTools messen.
3. Zustand nach unten verschieben, Inhalt als `children` übergeben.
4. Lange Listen mit `@tanstack/react-virtual`.
5. Große Teile mit `lazy(() => import("./Editor"))` nachladen.

## TypeScript

```tsx
type ButtonProps = React.ComponentProps<"button"> & { variant?: "primary" | "ghost" };

function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <button className={`btn btn-${variant} ${className ?? ""}`} {...props} />;
}
```

`children: React.ReactNode`, Events `React.ChangeEvent<HTMLInputElement>`, Ref `useRef<HTMLDivElement>(null)`. Kein `React.FC`.

## Fehler

| Meldung | Ursache |
|---|---|
| Too many re-renders | `onClick={set(1)}` statt `onClick={() => set(1)}`, oder `setState` beim Rendern |
| Hydration failed | Server und Client zeigen Verschiedenes: Datum, Zufall, `window`, ungültiges HTML wie `<div>` in `<p>` |
| Objects are not valid as a React child | Objekt statt Text ausgegeben |
| Rendered more hooks | Hook in Bedingung oder nach `return` |
| „0“ erscheint | `{items.length && …}`, richtig ist `{items.length > 0 && …}` |
| alter Wert im Timer | Funktionsform `set((x) => …)` oder `useEffectEvent` |

Testen: Vitest mit Testing Library, Elemente über Rolle suchen (`getByRole("button", { name: "Speichern" })`).
