/** Serves the built app and nothing else. deploy/cloudflare.mjs adds the file list. It never sees any records. */
import { FILES, HEADERS } from './files.js';

export default {
  fetch(request) {
    const { pathname } = new URL(request.url);
    const file = Object.hasOwn(FILES, pathname) ? FILES[pathname] : pathname === '/' ? FILES['/index.html'] : null;
    const headers = new Headers(HEADERS);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers });
    if (!file) return new Response('Not found', { status: 404, headers });
    headers.set('Content-Type', file.type);
    headers.set('ETag', file.etag);
    // Names under /assets/ change with their contents. Everything else is checked on every visit.
    headers.set('Cache-Control', pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    if ((request.headers.get('If-None-Match') ?? '').replaceAll('W/', '').includes(file.etag)) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : file.body, { headers });
  },
};
