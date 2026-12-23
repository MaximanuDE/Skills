# CSS

## Structure of a file

```css
@layer reset, base, components, utilities;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  * { margin: 0; }
  body { min-block-size: 100dvh; line-height: 1.5; }
  img, video, svg { display: block; max-inline-size: 100%; }
  input, button, textarea, select { font: inherit; }
  h1, h2, h3 { text-wrap: balance; }
}

@layer base {
  :root {
    color-scheme: light dark;
    --bg: light-dark(#fff, #14161a);
    --text: light-dark(#1b1d21, #e8eaed);
    --accent: oklch(0.6 0.18 255);
    --accent-soft: color-mix(in oklch, var(--accent) 15%, transparent);
    --accent-dark: oklch(from var(--accent) calc(l - 0.1) c h);
    --space: 1rem;
    --radius: 0.5rem;
  }
  body { background: var(--bg); color: var(--text); font-family: system-ui, sans-serif; }
}
```

- Later layers always win, no matter how specific the selector is. CSS outside any layer beats all layers. This removes the need for `!important`.
- Dark mode toggle: `document.documentElement.style.colorScheme = "dark"`. All `light-dark()` colors follow.

## Nesting

```css
.card {
  padding: var(--space);

  &:hover { background: var(--accent-soft); }
  & > h2 { font-size: 1.25rem; }
  &:has(img) { padding-block-start: 0; }
  @media (width >= 48rem) { display: flex; }
}
```

## Layout

```css
/* cards that wrap on their own */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  gap: var(--space);
}

/* aligned rows across cards */
.grid > article { display: grid; grid-row: span 3; grid-template-rows: subgrid; }

/* page width */
.wrap { inline-size: min(100% - 2rem, 70rem); margin-inline: auto; }

/* page with the footer at the bottom */
body { display: grid; grid-template-rows: auto 1fr auto; }
```

| Task | Tool |
|---|---|
| one direction | Flexbox with `gap` |
| two directions | Grid |
| centered | `display: grid; place-items: center` |
| aspect ratio | `aspect-ratio: 16 / 9; object-fit: cover` |
| sticks to the top | `position: sticky; top: 0`, fails if the parent has `overflow: hidden` |

If a flex or grid child overflows, `min-inline-size: 0` helps.

## Adapting to available space

```css
.sidebar { container: sidebar / inline-size; }

@container sidebar (width > 30rem) {
  .card { display: flex; }
}

h1 { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem); }
```

Size components by their **container**, and only the page by the window. An element cannot query itself, only its descendants can. On phones use `dvh` instead of `vh`. Always include a `rem` part in font sizes so that zooming works.

## Anchor Positioning

```css
.button { anchor-name: --menu; }
.menu {
  position: fixed;
  position-anchor: --menu;
  position-area: block-end span-inline-end;
  position-try-fallbacks: flip-block, flip-inline;
  margin: 0;
}
```

With `popover` and `popovertarget`, the button is the anchor automatically.

## Animation

```css
/* fade a popover in and out */
[popover] {
  opacity: 0;
  transition: opacity .2s, display .2s allow-discrete, overlay .2s allow-discrete;
}
[popover]:popover-open { opacity: 1; }
@starting-style { [popover]:popover-open { opacity: 0; } }

/* when scrolled into view */
@supports (animation-timeline: view()) {
  .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
}
@keyframes reveal { from { opacity: 0; translate: 0 2rem; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

- `transform`, `translate`, `scale`, `rotate` and `opacity` animate smoothly. `width`, `height` and `top` trigger layout recalculation.
- Expanding to content height, works everywhere: `grid-template-rows: 0fr` to `1fr`, child with `overflow: hidden`.

### View Transitions

```css
@view-transition { navigation: auto; } /* between pages of the same domain */
.hero { view-transition-name: hero; }  /* name must be unique on the page */
```

```js
if (document.startViewTransition) document.startViewTransition(() => update());
else update();
```

## Selectors

- `:is(h1, h2)` takes the highest specificity in its list, `:where(h1, h2)` has none.
- `:has()`: `form:has(:user-invalid)`, `li:has(+ li:hover)`.
- `:nth-child(2 of .active)`, `:not(.a, .b)`, `:focus-within`.

## Logical properties

`margin-inline`, `padding-block`, `inset-inline-start`, `inline-size` instead of `left`, `right`, `width`. The layout then also works for right-to-left scripts.

## Tailwind CSS 4

- Setup without a config file: `npm i tailwindcss @tailwindcss/vite`, add the plugin to Vite, and put `@import "tailwindcss";` in your CSS.
- Custom values in CSS: `@theme { --color-brand: oklch(0.6 0.18 255); }` gives you `bg-brand`, `text-brand`.
- Custom class: `@utility card { … }`. Include an old config: `@config "./tailwind.config.js"`.
- Renamed since v3: `shadow-sm` → `shadow-xs`, `rounded-sm` → `rounded-xs`, `outline-none` → `outline-hidden`, `!flex` → `flex!`, `bg-opacity-50` → `bg-black/50`.
- Never build class names from parts (`"text-" + color`): Tailwind only finds complete names in the source code.
