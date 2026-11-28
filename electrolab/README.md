# ElectroLab — The Invisible Force

An interactive, offline, 3D physics presentation about the **gold-leaf electroscope**,
built for a live Grade 10 classroom presentation (~8 minutes, with optional deeper exploration).

- 10 cinematic chapters (Definition → Limitations) with presenter notes
- A procedurally generated 3D electroscope: orbit, zoom, component selection, labels, exploded view
- **Charge Vision**: schematic charges and animated electron flow (only electrons ever move)
- A live physics laboratory: positive/negative rods, drag-to-approach, touch, Earth connection
- 5 guided experiments, a randomized **Mystery Charge** investigation, before/after comparison
- Works fully offline; a 2D diagram fallback when WebGL is unavailable

## Quick start (presentation day — no internet needed)

| Situation | What to do |
|---|---|
| Windows | Double-click **`Launch-ElectroLab.bat`** |
| macOS / Linux | Run `./launch.sh` |
| Node.js not installed | Open **`dist-single/index.html`** directly in Chrome / Edge / Firefox (one self-contained file) |
| Any OS with Node.js | `node serve.mjs` then open http://localhost:4173 |
| Python only | `cd dist && python -m http.server 4173` then open http://localhost:4173 |

The production builds (`dist/` and `dist-single/`) are already included, so none of these need
`npm install` or an internet connection. Fonts, icons and 3D assets are all bundled; the 3D
model and lighting are generated in code, so there are no external files to load.

> Tip: copy the whole `electrolab` folder onto the classroom computer the day before and test it once.
> Press **F** for fullscreen and **?** for all keyboard shortcuts.

## Development

```bash
npm install
npm run dev          # development server with hot reload
npm test             # physics engine + experiment unit tests (Vitest)
npm run build        # type-check, then build dist/ and dist-single/
npm run test:e2e     # browser end-to-end test of the production build (Playwright + Chromium)
```

Requirements: Node.js 20+ for development. Playwright/Chromium is only needed for `test:e2e`.

## Project structure

```
src/
  physics/      Pure simulation engine (no React, no Three.js) + unit tests
  content/      Chapters, components, history, guided experiments (all visible text)
  state/        Zustand store: simulation state, UI state, guided-experiment sequencer
  scene/        React Three Fiber scene: electroscope, charges, rod, Earth wire, camera
  fallback/     SVG electroscope — the 2D mode and the WebGL-unavailable fallback
  ui/           Reusable panels and controls
  modes/        Intro, Presentation, Laboratory, Finale
  index.css     Design tokens (Tailwind v4 @theme)
docs/           Science documentation, classroom guide, delivery report
tests/e2e.mjs   End-to-end browser test
serve.mjs       Zero-dependency offline web server
```

## Keyboard shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| → / Space | Next step or chapter | ← | Previous step or chapter |
| PgDn / PgUp | Next / previous chapter | 1–9, 0 | Jump to chapter |
| M | Chapter menu | N | Presenter notes |
| L | 3D laboratory | C | Mystery Charge Challenge |
| V | Realistic / Charge Vision | E | Exploded view |
| I | Component labels | O | Reset camera |
| F | Fullscreen | Esc | Back / close |
| (Lab) 1 / 2 | Negative / positive rod | (Lab) ← → | Move the rod |
| (Lab) T / G / R / 0 | Touch · Earth · Remove · Reset | ? | Shortcut help |

## Documentation

- [`docs/SCIENCE.md`](docs/SCIENCE.md) — how the simulation works and why it is scientifically correct
- [`docs/CLASSROOM-GUIDE.md`](docs/CLASSROOM-GUIDE.md) — an 8-minute demonstration script
- [`docs/REPORT.md`](docs/REPORT.md) — completed features, test results and known limitations
