# Tarek Gym

Static bilingual (Arabic / English) site with no build step. Host this folder as is (on Netlify: a separate site with base
directory `tarek-gym`, no build command, publish directory `tarek-gym`), or run `npx serve tarek-gym` locally.

- Prices, services, plate colours and the WhatsApp number: top of `app.js`; every price on the page comes from there.
- Loader, 3D scenes, particle body and scroll effects: `motion.js`, on the vendored three.js r159 (`vendor/`).
  Without WebGL the page falls back to the flat logo; with reduced motion the scenes stay still.
- `shapes.js` holds the logo as a 3D mesh. `python3 tools/inflate.py` regenerates it from `img/figure-*.webp`
  (needs numpy, scipy, pillow).
- Arabic text is in `index.html` (service names in `app.js`); the English is in each element's `data-en`.
