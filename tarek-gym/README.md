# Tarek Gym

Arabic / English website and shop for Tarek Gym (Braiqaa, Nabatieh): membership, session booking, physiotherapy and products.
Orders are written up at checkout and sent to the gym on WhatsApp. No online payment, no server.

`dist/index.html` is the whole site in one file. Host it with `dist/og.jpg` anywhere static.

- **Prices, services, products, WhatsApp number:** `src/data.js` (service prices also appear in the text of `src/index.html`).
- **Shop products are samples.** Replace `PRODUCTS` and set `SAMPLE_SHOP = false` before launch.
- **Page text:** `src/index.html`, Arabic in place with English in `data-en`. **Look:** `src/styles.css`. **Photos:** `src/assets`.
- **Build:** `npm install && npm run build`.
- **Before launch:** set `og:image` in `src/index.html` to the full URL on the real domain.

Photos: Unsplash and Pexels (free licences, commercial use allowed), except `hussein.webp`, supplied by the gym.
Unsplash: 1526506118085, 1549060279, 1590239926044, 1602143407151, 1638536532686, 1584735935682.
Pexels: 1229356, 414029, 2204196, 5473182, 8532616, 16513595, 6740753, 6296109, 9944002.
