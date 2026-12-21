import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createPriceServer } from '../server.mjs';

test('self-hosted prices are opt-in, restricted to known models and cached', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'optics-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(join(dir, 'index.html'), '<html><head></head></html>');
  await writeFile(join(dir, 'test.css'), 'body{}');
  let calls = 0;
  const server = createPriceServer(dir, async () => {
    calls++;
    return Response.json({ modelNumber: 'DL325', price: { currencyIso: 'USD', value: 100 } });
  });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const get = (path, options) => fetch('http://127.0.0.1:' + server.address().port + path, options);
  for (const path of ['/?pilot=1', '/index.html']) {
    assert.match(await (await get(path)).text(), /optics-live-prices/);
  }
  assert.equal(await (await get('/test.css')).text(), 'body{}');
  assert.equal((await get('/package.json')).status, 404);
  const api = '/api/optics/price?supplier=Newport&sku=';
  assert.equal((await get(api + 'DL325', { method: 'POST' })).status, 405);
  assert.equal((await get(api + 'UNKNOWN-MODEL')).status, 404);
  assert.equal(calls, 0);
  for (const suffix of ['', '&refresh=1']) {
    const quote = await (await get(api + 'DL325' + suffix)).json();
    assert.equal(quote.priceCents, 10000);
    assert.equal(quote.sku, 'DL325');
  }
  assert.equal(calls, 1);
});
