import catalog from './public/catalog/vendorCatalogIndex.json' with { type: 'json' };
import shelf from './src/data/generated/quickParts.json' with { type: 'json' };
import { thorlabsUS } from './thorlabs-us.mjs';
import { newportUS } from './newport-us.mjs';

export const pilotSkus = [
  'BA1/M', 'BA1S/M', 'BA2/M', 'TR30/M', 'TR40/M', 'TR50/M',
  'PH40/M', 'PH50/M', 'PH75/M', 'KM100CP/M',
];

// Only known supplier and SKU pairs may reach a vendor. URLs never come from the client.
const allowed = new Map([['Thorlabs', new Set()], ['Newport', new Set()]]);
for (const { supplier, partNumber, url } of catalog.components) {
  if (!url?.includes('/f/')) allowed.get(supplier)?.add(partNumber);
}
for (const [key, part] of Object.entries(shelf)) {
  const [supplier, sku] = key.split(':');
  if (!part.url?.includes('/f/')) allowed.get(supplier)?.add(sku);
}
const inFlight = new Map();

async function fetchPrices(supplier, skus, fetcher) {
  if (supplier === 'Newport') {
    const entry = await newportUS(skus[0], fetcher);
    return new Map([[skus[0], entry.priceCents]]);
  }
  return thorlabsUS(skus, fetcher);
}

const reply = (data, status = 200) =>
  Response.json(data, {status, headers:{'Cache-Control':'no-store'}});

export async function serveCatalogPrices(request, cache = globalThis.caches?.default, fetcher = fetch) {
  if (request.method !== 'GET') return new Response(null, { status:405, headers:{Allow:'GET'} });
  const {origin, searchParams} = new URL(request.url);
  const supplier = searchParams.get('supplier') ?? 'Thorlabs';
  const skus = [...new Set(searchParams.getAll('sku'))];
  if (!skus.length || skus.length > (supplier === 'Thorlabs' ? 20 : 1)) return new Response(null, {status:400});
  const valid = skus.filter(s => allowed.get(supplier)?.has(s));
  if (!valid.length) return new Response(null, {status:404});
  const refresh = searchParams.get('refresh') === '1';
  const key = sku => new Request(origin + '/api/optics/price?' + new URLSearchParams({supplier, sku}));
  const results = new Map();
  await Promise.all(valid.map(async sku => {
    const cached = await cache?.match(key(sku)).catch(() => undefined);
    if (!cached) return;
    const data = await cached.json();
    if (!cached.ok || !refresh || Date.now() - Date.parse(data.priceCheckedAt) < 300000)
      results.set(sku, data);
  }));
  const missing = valid.filter(s => !results.has(s)).sort();
  if (missing.length) {
    const batch = JSON.stringify([supplier, ...missing]);
    if (!inFlight.has(batch)) {
      inFlight.set(batch, fetchPrices(supplier, missing, fetcher)
        .catch(error => {
          console.warn('Catalog price unavailable', supplier, error?.name);
          return new Map();
        })
        .finally(() => inFlight.delete(batch)));
    }
    const prices = await inFlight.get(batch);
    await Promise.all(missing.map(async sku => {
      const priceCents = prices.get(sku);
      const data = priceCents
        ? {supplier, sku, currency:'USD', priceCents, priceCheckedAt:new Date().toISOString()}
        : {supplier, sku, error:'Price unavailable'};
      results.set(sku,data);
      const status = priceCents ? 200 : 503;
      const headers = {'Cache-Control':'public, max-age=' + (priceCents ? 21600 : 60)};
      await cache?.put(key(sku), Response.json(data, {status, headers})).catch(() => {});
    }));
  }
  if (skus.length === 1) {
    const data = results.get(skus[0]);
    return reply(data, data.error ? 503 : 200);
  }
  return reply([...results.values()]);
}
