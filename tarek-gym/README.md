# Tarek Gym

Arabic / English shop for Tarek Gym (Braiqaa, Nabatieh): membership, personal training and physiotherapy.
Orders are written up in the cart and sent to the gym on WhatsApp. No online payment, no server.

`dist/index.html` is the whole site in one file. Host it with `dist/og.jpg` anywhere static.

- **Change:** names, prices and the WhatsApp number in `src/data.js`; page text (Arabic, with English in `data-en`) in `src/index.html`; the look in `src/styles.css`.
- **Prices** also appear in `src/index.html` copy and on the 3D plates (`PRODUCT_PLATES` in `src/scene.js`).
- **Build:** `npm install && npm run build`. After changing plate prices, first run `npm run render` (needs Playwright and Python Pillow).
- **Before launch:** set `og:image` in `src/index.html` to the full URL on the real domain.
