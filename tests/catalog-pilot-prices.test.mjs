import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { thorlabsUS } from '../thorlabs-us.mjs';
import { pilotSkus, serveCatalogPrices } from '../pilot-prices.mjs';
import { getPilotGeometry } from '../scripts/vendor/pilot-geometry.mjs';

const request = (sku, refresh = 0) => new Request('https://example.org/api/optics/price?' +
  new URLSearchParams({ sku, refresh }));
const item = (code, amount) => ({ code, price: { list: { amount } } });
const response = (...items) => Response.json({ data: { products: { items } } });

test('the ten pilot US products have priced snapshots with matching geometry and links', async () => {
  const rows = JSON.parse(await readFile(new URL('../src/data/generated/pilot.json', import.meta.url)));
  assert.deepEqual(rows.map(x => x.partNumber), pilotSkus);
  for (const row of rows) {
    const dims = getPilotGeometry(row.partNumber, row.name);
    assert.equal(row.supplier, 'Thorlabs');
    assert.equal(row.url, 'https://www.thorlabs.com/item/' + row.partNumber.replace('/', '_'));
    assert.ok(row.priceCents > 0 && Date.parse(row.priceCheckedAt));
    assert.deepEqual([row.widthMm, row.heightMm, row.verticalMm, row.dimensionSource],
      [dims.widthMm, dims.heightMm, dims.verticalMm, dims.basis]);
  }
});

test('checks exact metric SKU and rejects ambiguous, empty or malformed prices', async () => {
  const result = await thorlabsUS(['BA2/M'], async (url, options) => {
    assert.equal(url, 'https://www.thorlabs.com/graphql');
    assert.match(JSON.parse(options.body).query, /currencyCode:"USD"/);
    assert.equal(JSON.parse(options.body).variables.filter, 'code:"BA2/M"');
    return response(item('BA2', 4), item('BA2S3/M', 21), item('BA2/M', 8.67));
  });
  assert.equal(result.get('BA2/M'), 867);
  for (const items of [[item('BA2', 11)], [item('BA2/M', 3), item('BA2/M', 4)], [item('BA2/M', null)], [item('BA2/M', 0)]]) {
    assert.ok(!(await thorlabsUS(['BA2/M'], async () => response(...items))).get('BA2/M'));
  }
});

test('requests outside the allowlist never contact vendors. Cache coalesces checks and limits refreshes', async () => {
  const cacheEntries = new Map();
  const cache = {
    match: async key => cacheEntries.get(key.url)?.clone(),
    put: async (key, r) => cacheEntries.set(key.url, r.clone()),
  };
  let calls = 0;
  const fetcher = async () => {
    calls++;
    return response(item('TR30/M', 5.76));
  };
  const check = (sku, force) => serveCatalogPrices(request(sku, force), cache, fetcher);
  assert.equal((await check('NOT-A-REAL-ARTICLE')).status, 404);
  assert.equal((await check('https://example.com')).status, 404);
  assert.equal(calls, 0);
  await Promise.all([check('TR30/M'), check('TR30/M')]);
  const result = await check('TR30/M', 1);
  assert.equal((await result.json()).priceCents, 576);
  assert.equal(calls, 1);
  const [key] = cacheEntries.keys();
  cacheEntries.set(key, Response.json({ priceCheckedAt: '2000-01-01' }));
  await check('TR30/M', 1);
  assert.equal(calls, 2);
  assert.equal((await serveCatalogPrices(request('PH50/M'), cache, async () => response())).status, 503);
});
