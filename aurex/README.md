# AUREX

The flagship website of AUREX, an independent digital studio.
Next.js (App Router), TypeScript, Tailwind CSS and Motion. No paid services, no trackers, no third-party requests.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # lint, types, tests, production build
npm start          # serve the production build
```

Node 22.18 or newer.

## Before launch

Copy `.env.example` to `.env.local`, or set the same variables on your host. `NEXT_PUBLIC_*` values are read at build time.

| Variable | What it does | If empty |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap, social cards | No canonical or sitemap entries |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Shown in contact and footer | Hidden |
| `NEXT_PUBLIC_WHATSAPP` | Digits only. Inquiries open a chat with this number | Uses the number in `src/config/site.ts` |
| `NEXT_PUBLIC_INSTAGRAM_URL` | Shown in contact and footer | Hidden |

The inquiry form checks the answers, then opens WhatsApp with the message already written. The visitor presses send there, so the site never claims a message was delivered. Nothing typed in the form is stored.

This folder is self-contained. When deploying from this repository, set the project root to `aurex/`. The `netlify.toml` at the repository root belongs to a different project.

For a static host with no build step, run `npm run export` and upload the contents of `out/`. Set `NEXT_PUBLIC_SITE_URL` first (see `.env.example`) so link previews, canonical URLs and the sitemap use the real address.

## Where things live

| Path | Contents |
|---|---|
| `src/config/site.ts` | Name, tagline, contact configuration, navigation |
| `src/content/offer.ts` | Services, prices, process, principles |
| `src/content/projects.ts` | The three concept projects |
| `src/components/` | Page sections and shared parts |
| `src/components/logo.tsx` | Vector trace of the official logo |
| `src/components/hero-light.tsx` | Real-time relighting of the hero |
| `src/app/concepts/` | The live concept sites (not indexed by search engines) |
| `art/` | Blender scenes for every image on the site |

## The hero

The scene is path-traced once per light. A small WebGL shader adds the five images together with changing weights, which relights real global illumination at almost no cost. Visitors with reduced motion, data saving or no WebGL get a still image made from the same mix.

## Rebuilding the images

```bash
pip install bpy pillow numpy
python art/hero.py raw/h wide 1920 64        # also: tall, and "depth" as a pass name
python art/process.py raw .                  # writes web assets
node art/capture.mjs                         # device screens and social card, needs Playwright and a running site on :3000
```

Resting light weights exist in both `art/process.py` and `hero-light.tsx`. Change them together.

## Content rules

All work shown is fictional and labelled as concept work. Replace it as real projects arrive. There are no testimonials, client logos or statistics, and none should be added unless they are real.

Fonts are open source under the SIL Open Font License, see `src/fonts/OFL.txt`.
