// Optional same-origin price service. Static deployments never use this route.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sirv from 'sirv';
import { serveCatalogPrices } from './pilot-prices.mjs';

// Entries are keyed by allowlisted supplier and SKU. Retain plain bodies so
// repeated hits do not accumulate unread branches of a cloned Response.
function priceCache() {
  const entries = new Map();
  return {
    async match(key) {
      const row = entries.get(key.url);
      if (!row) return;
      if (Date.now() < row.expires) return new Response(row.body, { status: row.status });
      entries.delete(key.url);
    },
    async put(key, result) {
      const seconds = Number(result.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]);
      if (seconds > 0) entries.set(key.url, {
        expires: Date.now() + seconds * 1000, status: result.status, body: await result.text(),
      });
    },
  };
}

export function createPriceServer(directory, fetcher = fetch) {
  const files = sirv(directory, { etag: true });
  const index = readFileSync(join(directory, 'index.html'), 'utf8')
    .replace('</head>', '<meta name="optics-live-prices" content="enabled"></head>');
  const cache = priceCache();
  return createServer(async (req, res) => {
    try {
      const url = new URL('http://localhost' + req.url);
      if (url.pathname === '/api/optics/price') {
        const result = await serveCatalogPrices(new Request(url, { method: req.method }), cache, fetcher);
        res.writeHead(result.status, Object.fromEntries(result.headers));
        res.end(Buffer.from(await result.arrayBuffer()));
        return;
      }
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      if (url.pathname === '/' || url.pathname === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
        res.end(index);
        return;
      }
      files(req, res);
    } catch {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    }
  });
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const dist = fileURLToPath(new URL('./dist/', import.meta.url));
  createPriceServer(dist).listen(port, host, () => {
    console.log(`Optical Table Layout with US price checks at http://${host}:${port}/`);
  });
}
