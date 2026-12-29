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
