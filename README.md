# Room 101

A collection of interactive text experiments built with [pretext](https://github.com/chenglou/pretext) — a library that measures and lays out text in pure arithmetic, with zero DOM reflow.

Each scene explores a different way to treat typography as a living, interactive medium rather than static content.

## Scenes

**Telescreen** — Text reflows in real-time around your cursor. Pretext re-layouts the entire paragraph every frame, computing line breaks against a circular exclusion zone that follows the mouse. No layout thrashing, just math.

**Memory Hole** — Words orbit a gravitational center in a canvas vortex. Each word is measured by pretext on init so the renderer knows exact glyph widths without ever touching the DOM.

**Thoughtcrime** — A particle system rendered entirely in ASCII. Particles splat onto a density field and characters are chosen from a brightness ramp — all at 60fps in a monospace grid.

**Newspeak** — Click to spawn words that fall with gravity, bounce off walls, and settle on the ground. Pretext measures each word at its randomized font size for accurate collision bounds.

**Doublethink** — A sine wave deforms line widths every frame. Pretext re-computes line breaks per-line with variable max widths, creating a continuously shifting paragraph shape.

## How it works

Traditional web text measurement requires inserting elements into the DOM and triggering browser layout — expensive and synchronous. Pretext sidesteps this entirely by pre-computing glyph metrics and performing layout in JavaScript. This means you can:

- Re-layout a full paragraph 60 times per second
- Compute line breaks with arbitrary per-line widths
- Measure word widths without any DOM access
- Treat text as a physics-driven, interactive material

The scenes use a mix of DOM element positioning and canvas rendering, but all text measurement and line-breaking is handled by pretext off the critical path.

## Stack

- [pretext](https://github.com/chenglou/pretext) — text measurement and layout
- [Vite](https://vitejs.dev) — dev server and bundler
- TypeScript
- No frameworks, no dependencies beyond pretext

## Running locally

```
npm install
npm run dev
```
