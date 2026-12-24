import { defineConfig } from 'astro/config';

// Netlify provides URL at build time. Without either variable the build still
// works; canonical tags and the sitemap are simply left out.
const site = process.env.SITE_URL || process.env.URL || undefined;

export default defineConfig({
  site,
  output: 'static',
  devToolbar: { enabled: false },
  // Keep every script external so the Content-Security-Policy can stay strict.
  vite: { build: { assetsInlineLimit: 0 } },
});
