---
name: react
description: React 19 with Hooks, Actions, Suspense, React Compiler and View Transitions, as of 19.3. Load when working with React components in .jsx or .tsx, useState, useEffect, useActionState, useOptimistic, use, Server Components, forms, context, performance, or errors such as "Too many re-renders" and hydration errors.
---

# React

As of: **React 19.3.1**, React Compiler 1.0. Docs: https://react.dev

With Next.js, also load the `nextjs` skill. New project without a framework: `npm create vite@latest` with the `react-ts` template. Create React App is discontinued.

## What changed with 19

| Before | Now |
|---|---|
| `forwardRef` | `ref` is a normal prop |
| `<Ctx.Provider value>` | `<Ctx value>` |
| `useContext(Ctx)` | still works, `use(Ctx)` may also be used inside conditions |
| loading in `useEffect` | Server Component, `use(promise)` or TanStack Query |
| `isLoading` and `error` by hand | `useActionState`, `<form action={…}>` |
| `useMemo`, `useCallback`, `memo` everywhere | React Compiler |
| react-helmet | `<title>` and `<meta>` directly in the component |
| `propTypes`, `defaultProps` | TypeScript, default values in the function |
| `ReactDOM.render` | `createRoot(el).render(<App />)` |

- **19.2:** `<Activity>`, `useEffectEvent`, `cacheSignal`.
- **19.3:** `<ViewTransition>` is stable, refs on Fragments, `browser()` from `react-dom`.

## Rules

1. Components are **pure**: change nothing while rendering, no `Math.random()`, no `Date.now()`, no reading of `ref.current`.
2. Hooks only at the top level, never after an early `return`. Exception: `use`.
3. Never mutate state directly: `setItems([...items, item])`, not `items.push(item)`.
4. `key` is a stable ID from the data, not the index.

`eslint-plugin-react-hooks` checks this. Do not silence its messages, fix the cause.

## State

```tsx
const [count, setCount] = useState(0);
setCount((c) => c + 1);                        // depends on the old value
const [data] = useState(() => expensiveInit()); // compute only once
```

- **Do not store anything twice.** Whatever can be computed, compute while rendering: `const visible = items.filter(…)`.
- Keep state as close as possible to where it is used. If a sibling needs it, lift it to the common parent.
- Reset state: give the component a different `key`, e.g. `<Profile key={userId} />`.
- Many related fields: `useReducer`.
- Filters, page and search belong in the URL, server data in a cache (framework or TanStack Query), not in global state.

## Effects are the exception

An Effect connects to something **outside** React: a subscription, a timer, a third-party library.

| Task | Instead of an Effect |
|---|---|
| derive a value from props | compute while rendering |
| react to a click | in the event handler |
| clear state when a prop changes | change the `key` |
| load data | Server Component, `use`, TanStack Query |
| read an external store | `useSyncExternalStore` |

```tsx
function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => notify("Connected", theme)); // always reads the current theme

  useEffect(() => {
    const connection = connect(roomId);
    connection.on("connected", () => onConnected());
    return () => connection.disconnect();
  }, [roomId]);

  return <h1>{roomId}</h1>;
}
```

In Strict Mode, every Effect runs twice during development. If that causes problems, the cleanup is missing.

## Forms and Actions

```tsx
import { useActionState, useOptimistic } from "react";
import { useFormStatus } from "react-dom";

type FormState = { error?: string };

function SubmitButton() {
  const { pending } = useFormStatus(); // only inside the form's subtree
  return <button disabled={pending}>{pending ? "Saving …" : "Save"}</button>;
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

- **Return** expected errors as state, throw unexpected ones: they end up in the Error Boundary.
- React clears uncontrolled fields after a successful Action. If the input should stay, return it as well and set it as `defaultValue`.

## Loading with Suspense

```tsx
import { Suspense, use } from "react";

function Comments({ promise }: { promise: Promise<Comment[]> }) {
  const comments = use(promise);
  return <ul>{comments.map((c) => <li key={c.id}>{c.text}</li>)}</ul>;
}

<ErrorBoundary fallback={<p>Failed to load</p>}>
  <Suspense fallback={<Skeleton />}>
    <Comments promise={commentsPromise} />
  </Suspense>
</ErrorBoundary>;
```

The promise must **not** be created while rendering the Client Component, otherwise it reloads endlessly. It comes from the server, a cache or an event. `ErrorBoundary` comes from the `react-error-boundary` package.

Separate urgent from non-urgent updates:

```tsx
const [isPending, startTransition] = useTransition();
startTransition(() => setTab("posts")); // old view stays interactive
const deferred = useDeferredValue(query); // slow list lags behind, input stays smooth
```

## Hiding and transitions

```tsx
<Activity mode={tab === "chat" ? "visible" : "hidden"}>
  <Chat />
</Activity>

<ViewTransition>
  {open && <Panel />}
</ViewTransition>
```

- `<Activity>` keeps state and input, but stops the Effects while it is hidden.
- `<ViewTransition>` only animates changes from a Transition, Suspense or `useDeferredValue`. An ordinary `setState` does not animate. Shared elements via `name`, appearance via CSS (`::view-transition-old(…)`), type of navigation with `addTransitionType("forward")`.

## Server and Client Components

Only with a framework (Next.js, React Router, Waku):

- Components run on the server by default: `async`, database access, no state, no events.
- `"use client"` at the top of a file sets the boundary: from there on, everything imported belongs to the client. Place it as far down the tree as possible.
- Pass Server Components into Client Components as `children`, do not import them.
- You can pass simple values, objects, `Date`, `Map`, promises and Server Functions. Normal functions cannot be passed.
- `"use server"` marks functions that the client calls. These are **public endpoints**: check authentication and input every time.

## Context

```tsx
const ThemeContext = createContext<Theme | null>(null);

export function useTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("useTheme requires <ThemeContext>");
  return theme;
}
```

Context suits values that rarely change, such as theme or user. For frequent changes, use state or a state library (Zustand, Jotai).

## Performance

1. Enable React Compiler (`babel-plugin-react-compiler`, in Next.js `reactCompiler: true`). It memoizes results by itself. New `useMemo` and `useCallback` calls are then almost never needed.
2. Measure with the Profiler in React DevTools.
3. Move state down, pass content as `children`.
4. Long lists with `@tanstack/react-virtual`.
5. Lazy-load large parts with `lazy(() => import("./Editor"))`.

## TypeScript

```tsx
type ButtonProps = React.ComponentProps<"button"> & { variant?: "primary" | "ghost" };

function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <button className={`btn btn-${variant} ${className ?? ""}`} {...props} />;
}
```

`children: React.ReactNode`, events `React.ChangeEvent<HTMLInputElement>`, ref `useRef<HTMLDivElement>(null)`. No `React.FC`.

## Errors

| Message | Cause |
|---|---|
| Too many re-renders | `onClick={set(1)}` instead of `onClick={() => set(1)}`, or `setState` while rendering |
| Hydration failed | server and client show different things: date, randomness, `window`, invalid HTML such as `<div>` in `<p>` |
| Objects are not valid as a React child | object rendered instead of text |
| Rendered more hooks | Hook in a condition or after `return` |
| "0" appears | `{items.length && …}`, correct is `{items.length > 0 && …}` |
| stale value in a timer | function form `set((x) => …)` or `useEffectEvent` |

Testing: Vitest with Testing Library, find elements by role (`getByRole("button", { name: "Save" })`).
