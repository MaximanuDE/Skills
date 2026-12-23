---
name: html-css-javascript
description: Webseiten mit reinem HTML, CSS und JavaScript bauen, Stand Ende 2026. Laden bei .html- und .css-Dateien, Layout, Responsive Design, Dark Mode, Animationen, Formularen, Dialogen, Popover, Barrierefreiheit, DOM-Code, fetch, Web Components oder der Frage, ob Browser eine Funktion schon können.
---

# HTML, CSS, JavaScript

Doku: https://developer.mozilla.org, Browserstand: https://webstatus.dev

Vertiefung: [references/css.md](references/css.md) (Layout, Farben, Animation) und [references/javascript.md](references/javascript.md) (Sprache, DOM, Netzwerk).

**Leitidee:** Erst prüfen, ob HTML oder CSS es allein kann. Vieles, wofür früher Bibliotheken nötig waren, ist eingebaut.

## Was Browser können

„Baseline“ heißt: läuft in aktuellen Versionen von Chrome, Edge, Firefox und Safari.

| Ohne Bedenken (seit über 2,5 Jahren überall) | Neu überall, bei alten Geräten Rückfall einplanen | Noch nicht überall |
|---|---|---|
| `<dialog>`, `inert` | Popover API | gestaltbares `<select>` |
| `:has()`, CSS-Nesting, `@layer` | Anchor Positioning | `interpolate-size`, Animation nach `auto` |
| Container Queries, Subgrid | View Transitions, auch zwischen Seiten | Masonry (`grid-lanes`) |
| `oklch()`, `color-mix()`, `light-dark()` | Scroll-Animationen (`animation-timeline`) | CSS `if()` |
| `text-wrap: balance` | `@starting-style`, `@scope`, `@property` | `text-wrap: pretty` |
| `:user-valid`, `:user-invalid` | `command` und `commandfor` | `interestfor` |
| Set-Methoden (`union` …) | `field-sizing: content` | `scheduler.postTask` |
| `Array.fromAsync` | Temporal, Navigation API, `using`, Iterator-Helfer | |

Für die mittlere Spalte: `@supports` in CSS, `if ("showPopover" in HTMLElement.prototype)` in JS. Die Seite muss ohne sie benutzbar bleiben.

## Grundgerüst

```html
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Seitentitel – Name der Website</title>
  <meta name="description" content="Ein Satz, worum es geht.">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/main.js"></script>
</head>
<body>
  <a class="skip-link" href="#inhalt">Zum Inhalt</a>
  <header><nav aria-label="Hauptmenü">…</nav></header>
  <main id="inhalt"><h1>Überschrift</h1></main>
  <footer>…</footer>
</body>
</html>
```

`type="module"` wartet von selbst auf das HTML und ist immer im strikten Modus.

## Das richtige Element

| Aufgabe | Element |
|---|---|
| zu einer Adresse | `<a href>` |
| etwas auslösen | `<button type="button">` |
| Fenster über der Seite | `<dialog>` |
| Menü, Tooltip, Hinweis | `popover` |
| Auf- und Zuklappen | `<details name="faq">`, gleicher `name` = nur eins offen |
| Suche | `<search>` |
| Vorschläge zu einem Textfeld | `<datalist>` |
| Fortschritt, Messwert | `<progress>`, `<meter>` |

Nie ein `<div>` mit Klick-Handler: Tastatur und Vorlesesoftware erreichen es nicht.

## Dialog und Popover

```html
<button type="button" commandfor="confirm" command="show-modal">Löschen</button>

<dialog id="confirm" closedby="any" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Wirklich löschen?</h2>
  <form method="dialog">
    <button value="cancel">Abbrechen</button>
    <button value="delete">Löschen</button>
  </form>
</dialog>

<button type="button" popovertarget="menu">Menü</button>
<div id="menu" popover>…</div>
```

```js
document.querySelector("#confirm").addEventListener("close", (event) => {
  if (event.target.returnValue === "delete") remove();
});
```

- `showModal()` hält den Fokus im Dialog und schließt mit Esc. `closedby="any"` erlaubt das Schließen per Klick daneben.
- `popover` schließt sich bei Klick daneben, `popover="manual"` nicht.
- Beide liegen im „Top Layer“: kein `z-index` nötig.

## Formulare

```html
<form action="/api/kontakt" method="post">
  <label for="email">E-Mail</label>
  <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint">
  <p id="email-hint">Wir antworten innerhalb eines Tages.</p>
  <button>Absenden</button>
</form>
```

```css
input:user-invalid { border-color: var(--danger); }
textarea { field-sizing: content; min-block-size: 4lh; }
```

- Jedes Feld hat ein `<label>`. `placeholder` ersetzt es nicht.
- Passender `type`, `inputmode` und `autocomplete` bringen die richtige Handytastatur und Autofill.
- `:user-invalid` erst nach der Eingabe, `:invalid` sofort beim Laden.
- Eigene Meldung: `input.setCustomValidity("…")`, mit `""` wieder löschen.
- Prüfung im Browser ist Komfort. **Der Server prüft immer noch einmal.**

## Bilder

```html
<img src="foto-800.avif"
     srcset="foto-400.avif 400w, foto-800.avif 800w, foto-1600.avif 1600w"
     sizes="(width < 700px) 100vw, 50vw"
     width="800" height="600" alt="Zwei Kinder im Schnee" loading="lazy">
```

- `width` und `height` immer angeben, sonst springt die Seite.
- Das wichtigste Bild oben: kein `lazy`, dafür `fetchpriority="high"`.
- `alt=""` bei reiner Dekoration.

## Barrierefreiheit

- Eine `<h1>`, danach keine Überschriftenebene überspringen.
- Fokus sichtbar lassen: `:focus-visible { outline: 2px solid; outline-offset: 2px; }`.
- Kontrast mindestens 4,5:1 für Text, 3:1 für große Schrift und Bedienelemente.
- Klickfläche mindestens 24 × 24 px, besser 44 × 44 px.
- `aria-*` nur, wenn kein passendes Element existiert. Knöpfe nur mit Symbol brauchen `aria-label`.
- Statusmeldungen, die später erscheinen, in ein vorhandenes `<div role="status">` schreiben.

## Leistung und Sicherheit

- Ziele: LCP unter 2,5 s, INP unter 200 ms, CLS unter 0,1.
- Schriften als `woff2` mit `font-display: swap`, wichtige per `<link rel="preload" as="font" crossorigin>`.
- `innerHTML` nie mit fremden Daten. `textContent` nehmen.
- Links mit `target="_blank"` sind in aktuellen Browsern automatisch `noopener`.
- Server-Header: `Content-Security-Policy`, Cookies mit `HttpOnly; Secure; SameSite=Lax`.
