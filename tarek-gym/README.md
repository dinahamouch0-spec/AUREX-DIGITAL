# Tarek Gym

Static bilingual (Arabic / English) site. No build step: open `index.html` or host this folder as is
(on Netlify: a separate site with base directory `tarek-gym`, no build command, publish directory `tarek-gym`).

- Prices, services, plate colours and the WhatsApp number: top of `app.js`; every price on the page comes from there.
- Loader, WebGL hero, particle body and scroll effects: `motion.js` (no libraries). With reduced motion on, they stay still.
- Arabic text is in `index.html` (service names in `app.js`); the English is in each element's `data-en`.
