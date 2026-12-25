# Tarek Gym Noir

The second, separate Tarek Gym site. The first one stays in `../tarek-gym`.
Plain HTML, CSS and JavaScript: open `index.html` from any web host, no build step.

- **Prices, services, texts of the plan:** the `ITEMS` list at the top of `app.js`. The four engraved
  prices are part of the rendered images in `img/f`, so a new price also needs new frames.
- **Phone number:** `PHONE` in `app.js`, and the links in `index.html`.
- **Hours:** the `#slots` list in `index.html` (`data-from` / `data-to` are 24-hour numbers).
- **Pictures:** `render/` holds the Blender 5.3 (`pip install bpy`) scenes. They load Mona Sans from
  `render/fonts/mona800.ttf` (Google Fonts, not included). Example, run inside `render/`:
  `python seq.py 900 40 0-56 frames/`

To confirm with the gym: that the number is on WhatsApp, the $30 physical therapy price, weekend hours.
