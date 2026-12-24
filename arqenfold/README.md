# ARQENFOLD website

The agency's own site. Static, built with [Astro](https://astro.build), in TypeScript and plain CSS. It uses no UI framework, no cookies, no analytics and no third-party requests.

It lives in its own folder because the repository root is a different live site. Nothing here affects that one.

## Run it

Needs Node 22.23.4 or newer.

```bash
cd arqenfold
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
|---|---|
| `npm run check` | Type check, production build and all browser tests |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve that build locally |
| `npm test` | Test the build: layout at six widths, accessibility (axe), concepts, form, menu, links, CSP |
| `npm run og` | Redraw the social card (`public/og.png`) while `npm run preview` is running |
| `npm run single-file` | Pack the homepage into one HTML file at `.preview/index.html` |

If the tests can't find a browser, run `npx playwright install chromium` once.

## Change the content

Services, process, questions, email and WhatsApp are all in `src/data/site.ts`. `email` and `whatsapp` are `null`, so no contact details are shown until you add them.

The three concepts are in `src/components/Work.astro` and `src/scripts/studies.ts`. They are labelled as studio concepts. Swap them for client work as you get it.

## Deploy to Netlify

1. **Add new site**, then **Import an existing project**, and choose this repository. Create a new site; don't change the existing one.
2. Set **Base directory** to `arqenfold`. The build command, output folder and security headers come from `arqenfold/netlify.toml`.
3. Deploy.
4. Open **Forms** and turn on **form detection**, then deploy once more. The form is not picked up until you do.
5. In the form notification settings, add the email address that should receive briefs.
6. Send yourself a test brief from the live site and check that it arrives.
7. Add your domain. Netlify passes the site address to the build, which fills in canonical links, the sitemap and the social card. Deploy again after changing the domain.

### Somewhere else

Any static host can serve `dist/`. Set `SITE_URL=https://yourdomain.com` when building, copy the headers from `netlify.toml`, and point the form's `action` at a form service, because the contact form relies on Netlify. Update the privacy page to match.
