# AUREX DIGITAL launch film

15 seconds, 1080×1920, 30 fps, H.264 + AAC. Finished file: `out/aurex-digital-launch-1080x1920.mp4`.

| Time | Shot | On screen |
|---|---|---|
| 0–3s | `gate` | YOUR BRAND DESERVES MORE. |
| 3–6s | `type` | DESIGN THAT COMMANDS ATTENTION. |
| 6–10s | `gallery` | Sérac, Corvane, Lowfire on desktop and phone |
| 10–13s | `edge` | BUILT TO IMPRESS. DESIGNED TO SELL. |
| 13–15s | `mark` | AUREX DIGITAL logo, DM US TO BUILD YOUR WEBSITE. |

## Rebuild

```bash
pip install bpy numpy pillow scipy          # Blender as a Python module
./render_plates.sh                          # 3D plates (hours on a CPU, resumable)
node comp/type.mjs type-layers              # typography, needs Playwright
python audio/score.py score.wav
mkdir -p out && python comp/comp.py plates type-layers score.wav out/aurex-digital-launch-1080x1920.mp4
```

Copy and text timing are in `comp/type.html`. Changing words there does not need a 3D render, except
"DESIGN THAT COMMANDS ATTENTION.", which is modelled in `scenes/film.py`.

## Sources

- Logo, typeface (SIL OFL, `assets/OFL.txt`), monogram geometry and page captures come from the AUREX website source.
- The three portfolio projects are fictional studio concepts, and are captioned that way.
- The score is synthesised in `audio/score.py`. No samples or licensed music.

# Website showcase film

20 seconds, same format. Source in `showcase/`, finished file `out/aurex-digital-showcase-1080x1920.mp4`.
`showcase/render.sh` runs the whole pipeline. `record.mjs` films the live concept sites (real scrolling, clicks and
site transitions), `scene.py` renders the devices, and `comp.py` lays the recordings back in at native sharpness.
Each site is captioned "Design concept". The small round pointer is the only thing added to the recordings, and the
sites' own concept banner is hidden.

# Website transformation film

15 seconds, same format. Source in `transform/`, finished file `out/aurex-digital-transformation-1080x1920.mp4`.
Halcère is a fictional perfume brand made for this film. Both websites (`before.html`, `after.html`) are design
concepts and carry the same product, price and scent notes. The film says so on screen while they are shown.
`bottle.py` models, photographs and relights the bottle; `render.sh` runs the whole pipeline.
Fonts: Italiana and Instrument Sans, both under the SIL Open Font License (included).

# Daily series, 5 to 11 January 2027

Seven 15-second films in `series/`. All shops are fictional; Sérac is an AUREX design concept.
- `render.sh ring|cup|house|serum`: website transformations (Ilvenne, Sarouna, Aldemere, Ondrelle). `products.py` models and films the product, `before.html` and `after.html` are the two websites, `score.py` the music.
- `film.mjs` + `film.py` with `signs|macro|lux`: "3 signs", "Look closer" (films the live Sérac site, which must be running on port 3111) and "What makes a website feel expensive?". `film_score.py` is the music.
Fonts are under the SIL Open Font License (included in `series/fonts`).

# Second week, 11 to 17 January 2027

Seven 15-second films that are already speaking on frame 0, because the first reels were watched for under three seconds on average (24 views, so an early hint only).
`film2.html` holds the films (`test`, `corvane`, `talk`, `lowfire`, `night`, `font`, `build`), `kit.js` and `end.js` the shared motion and the logo ending, `film2.mjs` renders them, `film_score.py` writes the music and `film.py` assembles.
Corvane and Lowfire are AUREX design concepts filmed live from the site on port 3111. All shops are fictional.
