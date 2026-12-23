# CSS

## Aufbau einer Datei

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

- Spätere Ebenen gewinnen immer, egal wie genau der Selektor ist. CSS ohne Ebene schlägt alle Ebenen. Damit entfällt `!important`.
- Umschalter für den Dark Mode: `document.documentElement.style.colorScheme = "dark"`. Alle `light-dark()`-Farben folgen.

## Verschachtelung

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
/* Karten, die sich selbst umbrechen */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
  gap: var(--space);
}

/* gleiche Zeilen über Karten hinweg */
.grid > article { display: grid; grid-row: span 3; grid-template-rows: subgrid; }

/* Seitenbreite */
.wrap { inline-size: min(100% - 2rem, 70rem); margin-inline: auto; }

/* Seite mit Fußzeile unten */
body { display: grid; grid-template-rows: auto 1fr auto; }
```

| Aufgabe | Mittel |
|---|---|
| eine Richtung | Flexbox mit `gap` |
| zwei Richtungen | Grid |
| mittig | `display: grid; place-items: center` |
| Verhältnis | `aspect-ratio: 16 / 9; object-fit: cover` |
| bleibt oben kleben | `position: sticky; top: 0`, scheitert an `overflow: hidden` beim Elternteil |

Läuft ein Flex- oder Grid-Kind über, hilft `min-inline-size: 0`.

## Anpassen an Platz

```css
.sidebar { container: sidebar / inline-size; }

@container sidebar (width > 30rem) {
  .card { display: flex; }
}

h1 { font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem); }
```

Bausteine nach ihrem **Container** ausrichten, nur die Seite nach dem Fenster. Ein Element kann nicht sich selbst abfragen, nur seine Nachfahren. Im Handy `dvh` statt `vh`. Schriftgrößen immer mit `rem`-Anteil, damit Zoomen wirkt.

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

Bei `popover` mit `popovertarget` ist der Knopf von selbst der Anker.

## Animation

```css
/* Ein- und Ausblenden eines Popovers */
[popover] {
  opacity: 0;
  transition: opacity .2s, display .2s allow-discrete, overlay .2s allow-discrete;
}
[popover]:popover-open { opacity: 1; }
@starting-style { [popover]:popover-open { opacity: 0; } }

/* beim Hineinscrollen */
@supports (animation-timeline: view()) {
  .reveal { animation: reveal linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
}
@keyframes reveal { from { opacity: 0; translate: 0 2rem; } }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

- Flüssig sind `transform`, `translate`, `scale`, `rotate`, `opacity`. `width`, `height`, `top` lösen Neuberechnung aus.
- Aufklappen auf Inhaltshöhe überall: `grid-template-rows: 0fr` nach `1fr`, Kind mit `overflow: hidden`.

### View Transitions

```css
@view-transition { navigation: auto; } /* zwischen Seiten derselben Domain */
.hero { view-transition-name: hero; }  /* Name muss auf der Seite eindeutig sein */
```

```js
if (document.startViewTransition) document.startViewTransition(() => update());
else update();
```

## Selektoren

- `:is(h1, h2)` übernimmt die höchste Genauigkeit, `:where(h1, h2)` hat keine.
- `:has()`: `form:has(:user-invalid)`, `li:has(+ li:hover)`.
- `:nth-child(2 of .active)`, `:not(.a, .b)`, `:focus-within`.

## Logische Eigenschaften

`margin-inline`, `padding-block`, `inset-inline-start`, `inline-size` statt `left`, `right`, `width`. Das Layout passt dann auch bei Schrift von rechts nach links.

## Tailwind CSS 4

- Einrichtung ohne Konfigurationsdatei: `npm i tailwindcss @tailwindcss/vite`, Plugin in Vite eintragen, in CSS `@import "tailwindcss";`.
- Eigene Werte in CSS: `@theme { --color-brand: oklch(0.6 0.18 255); }` ergibt `bg-brand`, `text-brand`.
- Eigene Klasse: `@utility card { … }`. Alte Konfiguration einbinden: `@config "./tailwind.config.js"`.
- Umbenannt seit v3: `shadow-sm` → `shadow-xs`, `rounded-sm` → `rounded-xs`, `outline-none` → `outline-hidden`, `!flex` → `flex!`, `bg-opacity-50` → `bg-black/50`.
- Klassennamen nie zusammensetzen (`"text-" + color`): Tailwind findet nur ganze Namen im Quelltext.
