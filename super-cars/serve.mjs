/* Serveur local : fichiers de dist/, et fonctions Netlify avec un stockage dans .donnees/. */
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';
const root = path.resolve('dist'), port = +process.env.PORT || 4321, token = 'local';
const blobs = new BlobsServer({ directory: path.resolve(process.env.SC_DONNEES ?? '.donnees'), token });
const { port: pb } = await blobs.start(), edge = `http://localhost:${pb}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: edge, uncachedEdgeURL: edge, token, siteID: 'local' })).toString('base64');
if (!process.env.SC_ADMIN_PASSWORD) console.log('! SC_ADMIN_PASSWORD absent : la connexion à /gestion.html sera refusée.');
const motif = (p) => new RegExp(`^${p.replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`);
const fonctions = await Promise.all((await readdir('netlify/functions')).map(async (f) => { const m = await import(path.resolve('netlify/functions', f)); return { run: m.default, ok: motif(m.config.path), non: (m.config.excludedPath ?? []).map(motif) }; }));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer(async (q, r) => {
  const url = new URL(q.url, `http://${q.headers.host}`), p = decodeURIComponent(url.pathname);
  try {
    const f = fonctions.find((x) => x.ok.test(p) && !x.non.some((n) => n.test(p)));
    if (f) {
      const corps = ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(await q.toArray());
      const rep = await f.run(new Request(url, { method: q.method, headers: q.headers, body: corps }), {});
      return r.writeHead(rep.status, Object.fromEntries(rep.headers)).end(Buffer.from(await rep.arrayBuffer()));
    }
    const fichier = path.join(root, path.extname(p) ? p : `${p}.html`);
    if (!fichier.startsWith(root + path.sep)) return r.writeHead(403).end();
    r.writeHead(200, { 'content-type': types[path.extname(fichier)] ?? 'application/octet-stream' }).end(await readFile(fichier));
  } catch (e) { if (e.code !== 'ENOENT') console.error(e); r.writeHead(e.code === 'ENOENT' ? 404 : 500).end('Introuvable'); }
}).listen(port, () => console.log(`http://localhost:${port}`));
