# Delivery report

## Test results (executed on the final build)

| Suite | Command | Result |
|---|---|---|
| Physics engine + guided experiments (Vitest) | `npm test` | **39 / 39 passed** |
| Type check (strict TypeScript) | `npm run typecheck` | no errors |
| Production build | `npm run build` | `dist/` and `dist-single/` built |
| End-to-end browser test (Chromium, production build) | `npm run test:e2e` | **32 / 32 passed** |
| Single-file build opened via `file://` | manual Playwright check | 3D renders, no errors, no network requests |

The end-to-end test clicks through: intro (title, skip, < 5 s), all 10 chapters via buttons,
arrows, number keys and the chapter menu; presenter notes; component selection and exploded view;
vision toggle; every guided experiment in both polarities including the wrong-grounding-order
branch; lab ↔ presentation round trip returning to the same chapter; free-lab contact, grounding,
refused touch-while-grounded, slider induction, keyboard controls, event log and before/after
comparison; the mystery challenge (answer and Charge Vision locked until an observation is made,
then a correct reveal and a new round); 2D mode, lightweight mode, sound, fullscreen, help overlay;
the finale; reduced motion; and a browser with WebGL disabled. It fails on any console error and
on any request that leaves the local server — none occurred.

Note: the interactive part of the e2e suite runs in *lightweight rendering* because the test
container uses software WebGL (~4 fps at full quality). The full-quality renderer was exercised
separately through screenshot runs with no errors.

## Completed features

- Cinematic opening (< 5 s): particles, lights rising from darkness, title sequence, Enter + Skip.
- Procedural 3D electroscope (knob, rod, stopper, gold leaves, glass case, base) with studio
  lighting generated in code; orbit, zoom, camera reset, hover highlight, selection with smooth
  camera focus, annotation labels, exploded view with automatic reassembly, cinematic rotation.
- Realistic ↔ Charge Vision with a top-to-bottom scan reveal. Fixed red ions; blue electrons that
  physically travel through the rod, along the Earth wire, and to/from the charged rod.
- Live laboratory: rod polarity, drag-to-approach (drag into the knob to touch), slider and
  keyboard alternatives, touch/lift, Earth switch, remove, reset; live status panel; event log;
  before/after comparison.
- Five guided experiments with step indicator, previous/next, replay, animated explanations,
  result and conclusion; polarity variants; wrong-order branch.
- Mystery Charge Challenge: random reference and unknown polarities, field notebook, locked
  answer until observed, explanation, score, new rounds.
- Presentation mode: 10 chapters, transitions, progress bar timed to ~8.4 min, chapter menu,
  presenter notes with time plan, fullscreen, arrow/clicker navigation that steps through
  embedded experiments, instant lab access and return, finale screen.
- Interactive history timeline; applications and limitations chapters.
- Optional synthesized sound design (off by default, no audio files).
- Lightweight renderer, 2D SVG fallback (automatic when WebGL is missing or crashes),
  reduced-motion support, rendering paused behind full-screen overlays and in hidden tabs.
- Fully offline: local fonts, no CDNs; zero-dependency server; Windows `.bat`; single-file build.

## Design note

The original brief specified a dark palette. At the presenter's request the interface was changed
to a **clean white laboratory theme** (white background, dark text) while keeping the metallic
gold accents and the required red (positive) and blue (negative) charge colours. All colours are
centralized as tokens in `src/index.css`.

## Known limitations

- The physics is qualitative by design: illustrative charge units, no Coulomb's-law forces, and
  leaf angles are educational approximations.
- Strong-field reversal (an opposite charge closing and re-opening the leaves) is not modelled;
  opposite-sign effects are limited to a moderate range, which the UI states when active.
- The charged rod is treated as a large reservoir: contact always brings the electroscope to the
  same standard charge, and the rod does not lose charge.
- Grounding is modelled as instantaneous; charge leakage over time (humidity) is explained in the
  Limitations chapter but not simulated.
- The `dist/` build must be served over `http://` (use the launcher or `serve.mjs`);
  `dist-single/index.html` is the version that opens by double-click.
- The 3D bundle is ~1 MB (gzipped ~290 kB); it loads lazily after the interface appears.
