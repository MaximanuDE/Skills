# JavaScript im Browser

## Sprache

```js
const { name = "Gast", address: { city } = {} } = user;
const next = { ...settings, theme: "dark" };
const title = post?.meta?.title ?? "Ohne Titel";
options.retries ??= 3;

items.at(-1);
items.toSorted((a, b) => a.price - b.price); // verändert items nicht
items.with(0, first);
Object.groupBy(items, (item) => item.category);
structuredClone(data);                       // tiefe Kopie
new Set(a).intersection(new Set(b));
```

- `const` als Standard, `let` nur bei Neuzuweisung, nie `var`. Immer `===`.
- `||` ersetzt auch `0` und `""`, `??` nur `null` und `undefined`.
- `sort()`, `reverse()` und `splice()` verändern das Original, `toSorted()`, `toReversed()`, `toSpliced()` nicht.
- `sort()` ohne Funktion vergleicht als Text: `[10, 9]` bleibt so.
- Kommazahlen sind ungenau (`0.1 + 0.2`). Geld in Cent rechnen.

Neu überall verfügbar:

```js
users.values().filter((u) => u.active).map((u) => u.name).take(10).toArray(); // arbeitet erst beim Abruf
await Promise.try(() => mayThrow());
new RegExp(RegExp.escape(input), "i");
const config = (await import("./config.json", { with: { type: "json" } })).default;

{
  using lock = acquire(); // lock[Symbol.dispose]() läuft am Blockende
}
```

## Datum mit Temporal

```js
const today = Temporal.Now.plainDateISO();
const due = today.add({ days: 14 });
const days = today.until(Temporal.PlainDate.from("2027-01-01")).total("days");
const meeting = Temporal.ZonedDateTime.from("2027-03-01T10:00[Europe/Berlin]");
meeting.toLocaleString("de-DE", { dateStyle: "full", timeStyle: "short" });
```

`PlainDate` für Geburtstage, `ZonedDateTime` für Termine, `Instant` für Zeitstempel. Temporal ist seit Dezember 2026 in allen Browsern, für ältere `@js-temporal/polyfill`. Bei `Date` beginnen Monate bei 0.

Ausgabe: `Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })`, `Intl.RelativeTimeFormat`, `Intl.ListFormat`.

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
row.querySelector(".title").textContent = todo.title; // sicher, kein innerHTML
list.append(row);
```

- Ein Handler am Elternteil reicht für alle Kinder, auch spätere.
- Mehrere Handler zusammen lösen: `addEventListener("scroll", fn, { signal, passive: true })`, dann `controller.abort()`.
- Statt Scroll-Handlern: `IntersectionObserver` (sichtbar?), `ResizeObserver` (Größe).
- Zustand als Attribut (`data-open`) ablegen und in CSS gestalten.

## Netzwerk

```js
async function getJson(url, { timeout = 8000, ...init } = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout), ...init });
  if (!response.ok) throw new Error(`HTTP ${response.status}`, { cause: response });
  return response.json();
}

const [user, posts] = await Promise.all([getJson("/api/me"), getJson("/api/posts")]);
```

- `fetch` wirft nur bei Netzfehlern. `response.ok` selbst prüfen.
- Unabhängige Abfragen mit `Promise.all` gleichzeitig, `Promise.allSettled`, wenn einzelne fehlschlagen dürfen.
- Senden: `body: JSON.stringify(data)` mit `Content-Type: application/json`, oder `body: new FormData(form)` **ohne** eigenen Content-Type.
- Bei der Suche während des Tippens: 250 ms warten und die vorige Anfrage mit `AbortController` abbrechen.
- Vom Server laufend empfangen: `EventSource`. In beide Richtungen: `WebSocket`.

## Speichern

| Mittel | Wofür |
|---|---|
| `localStorage` | kleine Einstellungen, nur Text, in `try` (kann gesperrt sein) |
| `sessionStorage` | bis zum Schließen des Tabs |
| IndexedDB (Paket `idb`) | größere Daten |
| Cookie mit `HttpOnly` | Anmeldung, setzt der Server |

Anmelde-Token nie in `localStorage`: jedes eingeschleuste Skript kann es lesen.

## Module

```js
import { sum } from "./math.js";       // Endung nötig
const { Chart } = await import("./chart.js"); // erst bei Bedarf
```

Ohne Bundler ordnet eine Import Map Namen zu: `<script type="importmap">{"imports": {"lit": "/vendor/lit.js"}}</script>`.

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

## Projekt mit Vite 8

```bash
npm create vite@latest
```

Umgebungsvariablen für den Browser beginnen mit `VITE_` und sind öffentlich: keine Geheimnisse hinein. Tests mit Vitest, echte Browser mit Playwright.
