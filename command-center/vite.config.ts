import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Keep in step with netlify.toml. Preview sends the same policy, so the end-to-end run tests it. */
const headers = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

const dataUri = (file: string, type: string) => `data:${type};base64,${readFileSync(file, 'base64')}`;

/** `vite build --mode standalone`: one HTML file that opens with a double-click, no server and no network access. */
const standalone = (): Plugin => ({
  name: 'aurex-standalone', enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') throw new Error('index.html is missing from the bundle');
    let js = '', css = '';
    for (const [name, f] of Object.entries(bundle)) {
      if (f.type === 'chunk') js += f.code;
      else if (name.endsWith('.css')) css += String(f.source);
      if (name !== 'index.html') delete bundle[name];
    }
    // Everything is already in this file, so there is nothing for Vite to preload.
    js = js.replace(/__VITE_PRELOAD__\w*/g, '[]');
    const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
    html.source = String(html.source)
      .replace(/<script type="module"[^>]*><\/script>|<link rel="(stylesheet|modulepreload|manifest|apple-touch-icon)"[^>]*>/g, '')
      .replace(/href="[^"]*favicon\.svg"/, () => `href="${dataUri('public/favicon.svg', 'image/svg+xml')}"`)
      .replace('<meta charset="UTF-8" />', (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
      .replace('</head>', () => `<style>${css.replaceAll('</style', '<\\/style')}</style></head>`)
      .replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')}</script></body>`);
    html.fileName = 'AUREX-Command-Center.html';
  },
});

export default defineConfig(({ mode }) => { const single = mode === 'standalone'; return {
  define: { __IMAGES__: JSON.stringify(single ? Object.fromEntries(readdirSync('public/portfolio').map((f) => [`portfolio/${f}`, dataUri(`public/portfolio/${f}`, 'image/jpeg')])) : {}) },
  publicDir: single ? false : 'public',
  preview: { headers },
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(), tailwindcss(),
    single && standalone(),
    VitePWA({
      disable: single,
      // 'prompt': a new version waits until the user chooses to reload.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'AUREX Command Center', short_name: 'AUREX', description: 'Private business operating system',
        display: 'standalone', start_url: './', scope: './', background_color: '#08090B', theme_color: '#08090B',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'], maximumFileSizeToCacheInBytes: 4e6 },
    }),
  ],
  build: single
    ? { outDir: 'dist-standalone', assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 9000, rolldownOptions: { output: { codeSplitting: false } } }
    : { chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'], setupFiles: ['tests/unit/setup.ts'] },
}; });
