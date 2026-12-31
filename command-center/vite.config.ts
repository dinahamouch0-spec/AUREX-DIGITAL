import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** The Supabase project this build talks to, if any. Checked here so a mistake stops the build, not the app. */
function cloud(mode: string) {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...(mode === 'standalone' || mode === 'test' ? { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' } : {}) };
  const { VITE_SUPABASE_URL: url = '', VITE_SUPABASE_PUBLISHABLE_KEY: key = '' } = env;
  if (!url && !key) return '';
  if (!url || !key) throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, or neither.');
  const { origin, hostname } = new URL(url);
  if (origin !== url || !(hostname.endsWith('.supabase.co') || hostname === 'localhost')) throw new Error('VITE_SUPABASE_URL must look like https://project.supabase.co, with nothing after it.');
  if (!key.startsWith('sb_publishable_')) throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY must be the publishable key, which starts with sb_publishable_. Never use a secret key here.');
  return origin;
}
/** Sent by `vite preview`, so the end-to-end run tests them, and written to dist/_headers for Cloudflare Pages and Netlify. */
const headers = (api: string) => ({
  'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'${api && ` ${api}`}; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`,
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
});
const headersFile = (api: string): Plugin => ({
  name: 'aurex-headers', apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: '_headers', source: `/*\n${Object.entries(headers(api)).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/sw.js\n  Cache-Control: no-cache\n` }); },
});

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

export default defineConfig(({ mode }) => { const single = mode === 'standalone', api = cloud(mode); return {
  define: { ...(api ? {} : { 'import.meta.env.VITE_SUPABASE_URL': '""', 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '""' }), __IMAGES__: JSON.stringify(single ? Object.fromEntries(readdirSync('public/portfolio').map((f) => [`portfolio/${f}`, dataUri(`public/portfolio/${f}`, 'image/jpeg')])) : {}) },
  publicDir: single ? false : 'public',
  preview: { headers: headers(api) },
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(), tailwindcss(),
    single ? standalone() : headersFile(api),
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
