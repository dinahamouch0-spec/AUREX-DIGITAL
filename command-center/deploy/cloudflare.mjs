/**
 * Publishes a built folder to Cloudflare Pages in one request:
 *   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node deploy/cloudflare.mjs dist project-name
 * The token needs only Account, Cloudflare Pages, Edit. The app's files travel inside a small server script,
 * because the separate file upload needs a second pass that some secure proxies cannot forward.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const [dir, project] = process.argv.slice(2), { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
if (!dir || !project || !account || !token) throw new Error('Usage: see the top of deploy/cloudflare.mjs');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const paths = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== '_headers').map((f) => join(f.parentPath, f.name).slice(join(dir).length + 1).replaceAll('\\', '/'));
const headers = Object.fromEntries(readFileSync(join(dir, '_headers'), 'utf8').split('\n\n')[0].split('\n').slice(1).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

const bundle = new FormData(), imports = [], entries = [];
bundle.set('metadata', JSON.stringify({ main_module: 'worker.js', compatibility_date: '2026-01-01' }));
const add = (name, body, type) => bundle.set(name, new File([body], name, { type }), name);
paths.forEach((p, i) => {
  const type = TYPES[extname(p)], body = readFileSync(join(dir, p));
  if (!type) throw new Error(`Unexpected file in the build: ${p}`);
  add(`f${i}.bin`, body, 'application/octet-stream');
  imports.push(`import f${i} from './f${i}.bin';`);
  entries.push(`${JSON.stringify(`/${p}`)}: { type: ${JSON.stringify(type)}, etag: '"${createHash('sha256').update(body).digest('hex').slice(0, 24)}"', body: f${i} }`);
});
add('files.js', `${imports.join('\n')}\nexport const FILES = {\n${entries.join(',\n')}\n};\nexport const HEADERS = ${JSON.stringify(headers)};\n`, 'application/javascript+module');
add('worker.js', readFileSync(new URL('./worker.js', import.meta.url)), 'application/javascript+module');

const form = new FormData(), packed = new Response(bundle);
form.set('manifest', '{}'); form.set('branch', 'main');
form.set('_worker.bundle', new File([await packed.arrayBuffer()], '_worker.bundle', { type: packed.headers.get('content-type') }));
const api = `https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/${project}/deployments`, auth = { authorization: `Bearer ${token}` };
let r = await (await fetch(api, { method: 'POST', headers: auth, body: form })).json();
if (!r.success) throw new Error(JSON.stringify(r.errors));
const { id, url } = r.result;
for (let i = 0; i < 30; i++) {
  const s = (await (await fetch(`${api}/${id}`, { headers: auth })).json()).result?.latest_stage;
  if (s?.name === 'deploy' && s.status === 'success') { console.log(`Published ${paths.length} files: ${url}`); process.exit(0); }
  if (s?.status === 'failure') { console.error('Failed', JSON.stringify((await (await fetch(`${api}/${id}/history/logs`, { headers: auth })).json()).result?.data?.slice(-5))); process.exit(1); }
  await new Promise((f) => setTimeout(f, 2000));
}
console.error('Still publishing. Check the Cloudflare dashboard.'); process.exit(1);
