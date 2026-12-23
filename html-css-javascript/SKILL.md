---
name: html-css-javascript
description: Build web pages with plain HTML, CSS and JavaScript, as of late 2026. Load when working with .html and .css files, layout, responsive design, dark mode, animations, forms, dialogs, popovers, accessibility, DOM code, fetch, Web Components, or when the question is whether browsers already support a feature.
---

# HTML, CSS, JavaScript

Docs: https://developer.mozilla.org, browser support: https://webstatus.dev

More detail: [references/css.md](references/css.md) (layout, colors, animation) and [references/javascript.md](references/javascript.md) (language, DOM, network).

**Guiding principle:** First check whether HTML or CSS can do it alone. Much of what used to require libraries is now built in.

## What browsers can do

"Baseline" means: works in current versions of Chrome, Edge, Firefox and Safari.

| Safe to use (everywhere for over 2.5 years) | New everywhere, plan a fallback for old devices | Not everywhere yet |
|---|---|---|
| `<dialog>`, `inert` | Popover API | customizable `<select>` |
| `:has()`, CSS nesting, `@layer` | Anchor Positioning | `interpolate-size`, animating to `auto` |
| Container queries, subgrid | View Transitions, including between pages | Masonry (`grid-lanes`) |
| `oklch()`, `color-mix()`, `light-dark()` | Scroll animations (`animation-timeline`) | CSS `if()` |
| `text-wrap: balance` | `@starting-style`, `@scope`, `@property` | `text-wrap: pretty` |
| `:user-valid`, `:user-invalid` | `command` and `commandfor` | `interestfor` |
| Set methods (`union` …) | `field-sizing: content` | `scheduler.postTask` |
| `Array.fromAsync` | Temporal, Navigation API, `using`, iterator helpers | |

For the middle column: `@supports` in CSS, `if ("showPopover" in HTMLElement.prototype)` in JS. The page must remain usable without these features.

## Basic skeleton

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Page title – Site name</title>
  <meta name="description" content="One sentence about what this page covers.">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/main.js"></script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <header><nav aria-label="Main menu">…</nav></header>
  <main id="content"><h1>Heading</h1></main>
  <footer>…</footer>
</body>
</html>
```

`type="module"` waits for the HTML automatically and always runs in strict mode.

## The right element

| Task | Element |
|---|---|
| go to an address | `<a href>` |
| trigger something | `<button type="button">` |
| window on top of the page | `<dialog>` |
| menu, tooltip, hint | `popover` |
| expand and collapse | `<details name="faq">`, same `name` = only one open |
| search | `<search>` |
| suggestions for a text field | `<datalist>` |
| progress, measured value | `<progress>`, `<meter>` |

Never use a `<div>` with a click handler: keyboards and screen readers cannot reach it.

## Dialog and popover

```html
<button type="button" commandfor="confirm" command="show-modal">Delete</button>

<dialog id="confirm" closedby="any" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Really delete?</h2>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>

<button type="button" popovertarget="menu">Menu</button>
<div id="menu" popover>…</div>
```

```js
document.querySelector("#confirm").addEventListener("close", (event) => {
  if (event.target.returnValue === "delete") remove();
});
```

- `showModal()` keeps focus inside the dialog and closes on Esc. `closedby="any"` allows closing by clicking outside.
- `popover` closes when you click outside, `popover="manual"` does not.
- Both live in the "top layer": no `z-index` needed.

## Forms

```html
<form action="/api/contact" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint">
  <p id="email-hint">We reply within one day.</p>
  <button>Submit</button>
</form>
```

```css
input:user-invalid { border-color: var(--danger); }
textarea { field-sizing: content; min-block-size: 4lh; }
```

- Every field has a `<label>`. `placeholder` does not replace it.
- The right `type`, `inputmode` and `autocomplete` give you the correct mobile keyboard and autofill.
- `:user-invalid` applies only after input, `:invalid` immediately on load.
- Custom message: `input.setCustomValidity("…")`, clear it again with `""`.
- Validation in the browser is a convenience. **The server always validates again.**

## Images

```html
<img src="photo-800.avif"
     srcset="photo-400.avif 400w, photo-800.avif 800w, photo-1600.avif 1600w"
     sizes="(width < 700px) 100vw, 50vw"
     width="800" height="600" alt="Two children in the snow" loading="lazy">
```

- Always set `width` and `height`, otherwise the page jumps.
- The most important image at the top: no `lazy`, use `fetchpriority="high"` instead.
- `alt=""` for purely decorative images.

## Accessibility

- One `<h1>`, then do not skip heading levels.
- Keep focus visible: `:focus-visible { outline: 2px solid; outline-offset: 2px; }`.
- Contrast of at least 4.5:1 for text, 3:1 for large text and controls.
- Click targets of at least 24 × 24 px, preferably 44 × 44 px.
- Use `aria-*` only when no suitable element exists. Icon-only buttons need `aria-label`.
- Write status messages that appear later into an existing `<div role="status">`.

## Performance and security

- Targets: LCP under 2.5 s, INP under 200 ms, CLS under 0.1.
- Fonts as `woff2` with `font-display: swap`, important ones via `<link rel="preload" as="font" crossorigin>`.
- Never use `innerHTML` with untrusted data. Use `textContent`.
- Links with `target="_blank"` are automatically `noopener` in current browsers.
- Server headers: `Content-Security-Policy`, cookies with `HttpOnly; Secure; SameSite=Lax`.
