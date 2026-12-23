# JavaScript in the browser

## Language

```js
const { name = "Guest", address: { city } = {} } = user;
const next = { ...settings, theme: "dark" };
const title = post?.meta?.title ?? "Untitled";
options.retries ??= 3;

items.at(-1);
items.toSorted((a, b) => a.price - b.price); // does not modify items
items.with(0, first);
Object.groupBy(items, (item) => item.category);
structuredClone(data);                       // deep copy
new Set(a).intersection(new Set(b));
```

- `const` by default, `let` only when reassigning, never `var`. Always `===`.
- `||` also replaces `0` and `""`, `??` only `null` and `undefined`.
- `sort()`, `reverse()` and `splice()` modify the original, `toSorted()`, `toReversed()` and `toSpliced()` do not.
- `sort()` without a function compares as text: `[10, 9]` stays as is.
- Decimal numbers are imprecise (`0.1 + 0.2`). Calculate money in cents.

Newly available everywhere:

```js
users.values().filter((u) => u.active).map((u) => u.name).take(10).toArray(); // does no work until consumed
await Promise.try(() => mayThrow());
new RegExp(RegExp.escape(input), "i");
const config = (await import("./config.json", { with: { type: "json" } })).default;

{
  using lock = acquire(); // lock[Symbol.dispose]() runs at the end of the block
}
```

## Dates with Temporal

```js
const today = Temporal.Now.plainDateISO();
const due = today.add({ days: 14 });
const days = today.until(Temporal.PlainDate.from("2027-01-01")).total("days");
const meeting = Temporal.ZonedDateTime.from("2027-03-01T10:00[Europe/Berlin]");
meeting.toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" });
```

`PlainDate` for birthdays, `ZonedDateTime` for appointments, `Instant` for timestamps. Temporal has been in all browsers since December 2026, use `@js-temporal/polyfill` for older ones. With `Date`, months start at 0.

Output: `Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" })`, `Intl.RelativeTimeFormat`, `Intl.ListFormat`.

## DOM

```js
const list = document.querySelector("#todos");

list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  remove(button.dataset.id);
});

const template = document.querySelector("#todo-template");
const row = template.content.cloneNode(true);
row.querySelector(".title").textContent = todo.title; // safe, no innerHTML
list.append(row);
```

- One handler on the parent is enough for all children, including ones added later.
- Remove several handlers at once: `addEventListener("scroll", fn, { signal, passive: true })`, then `controller.abort()`.
- Instead of scroll handlers: `IntersectionObserver` (visible?), `ResizeObserver` (size).
- Store state as an attribute (`data-open`) and style it in CSS.

## Network

```js
async function getJson(url, { timeout = 8000, ...init } = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout), ...init });
  if (!response.ok) throw new Error(`HTTP ${response.status}`, { cause: response });
  return response.json();
}

const [user, posts] = await Promise.all([getJson("/api/me"), getJson("/api/posts")]);
```

- `fetch` only throws on network errors. Check `response.ok` yourself.
- Run independent requests in parallel with `Promise.all`, or `Promise.allSettled` if individual ones may fail.
- Sending: `body: JSON.stringify(data)` with `Content-Type: application/json`, or `body: new FormData(form)` **without** setting your own Content-Type.
- For search as you type: wait 250 ms and cancel the previous request with `AbortController`.
- Continuous updates from the server: `EventSource`. Both directions: `WebSocket`.

## Storage

| Tool | Use for |
|---|---|
| `localStorage` | small settings, text only, inside `try` (may be blocked) |
| `sessionStorage` | until the tab is closed |
| IndexedDB (package `idb`) | larger data |
| Cookie with `HttpOnly` | login, set by the server |

Never store login tokens in `localStorage`: any injected script can read them.

## Modules

```js
import { sum } from "./math.js";       // extension required
const { Chart } = await import("./chart.js"); // only when needed
```

Without a bundler, an import map assigns names: `<script type="importmap">{"imports": {"lit": "/vendor/lit.js"}}</script>`.

## Web Components

```js
class CopyButton extends HTMLElement {
  #controller;

  connectedCallback() {
    this.#controller = new AbortController();
    this.addEventListener("click", () => navigator.clipboard.writeText(this.getAttribute("value")), {
      signal: this.#controller.signal,
    });
  }

  disconnectedCallback() {
    this.#controller.abort();
  }
}
customElements.define("copy-button", CopyButton);
```

## Project with Vite 8

```bash
npm create vite@latest
```

Environment variables for the browser start with `VITE_` and are public: do not put secrets in them. Test with Vitest, and in real browsers with Playwright.
