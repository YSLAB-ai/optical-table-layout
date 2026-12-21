import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { coverage, enrich, mergeDiscoveries } from '../scripts/populate-optics.mjs';
import { serveCatalogPrices } from '../pilot-prices.mjs';
import { newportUS } from '../newport-us.mjs';

const read = name => readFile(new URL('../'+name, import.meta.url),'utf8');
const data = JSON.parse(await read('public/catalog/vendorCatalogIndex.json'));
const byKey = new Map(data.components.map(x=>[x.supplier+':'+x.partNumber,x]));

test('published catalog and coverage agree across all parts', () => {
  assert.equal(byKey.size, data.components.length);
  assert.equal(new Set(data.components.map(x=>x.id)).size,byKey.size);
  assert.ok(byKey.size >= 43332);
  assert.deepEqual(coverage(data.components),data.coverage);
  for (const row of byKey.values()) {
    const url = new URL(row.url);
    assert.equal(url.protocol,'https:');
    assert.ok(Number.isSafeInteger(row.priceCents) && row.priceCents >= 0);
    if (row.priceCents) assert.ok(row.priceLocked || Date.parse(row.priceCheckedAt || row.priceAsOf));
    assert.ok(['title','spec','cad','schematic'].includes(row.dimensionSource));
    if (row.dimensionSource !== 'schematic') assert.ok(row.widthMm>0 && row.heightMm>0 && row.dimensionNote);
    if (url.pathname.startsWith('/f/')) assert.equal(row.priceCents,0);
  }
});

test('the price endpoint excludes family pages and recognises quick parts outside the full catalog', async () => {
  const request = (supplier, sku) => new Request('https://example.org/api/optics/price?' +
    new URLSearchParams({supplier, sku}));
  const family = data.components.find(x=>x.supplier==='Newport' && x.url.includes('/f/'));
  let calls = 0;
  const fake = async () => {
    calls++;
    return Response.json({data: {products: {items: [{code:'PH05',price:{list:{amount:1}}}]}}});
  };
  assert.equal((await serveCatalogPrices(request('Newport',family.partNumber),null,fake)).status,404);
  assert.equal(calls,0);
  assert.equal((await serveCatalogPrices(request('Thorlabs','PH05'),null,fake)).status,200);
  assert.equal(calls,1);
});

test('partial discoveries only append new supplier and model pairs', () => {
  const current = byKey.get('Newport:DL325');
  const other = {...current, supplier:'Other'};
  const extra = {...current, partNumber:'New part'};
  assert.deepEqual(mergeDiscoveries([current]), [current]);
  assert.deepEqual(mergeDiscoveries([current], [{...current,priceCents:1},other,extra,extra]),
    [current,other,extra]);
});

test('mechanical data and price provenance survive an offline rebuild', () => {
  const dl = byKey.get('Newport:DL325');
  assert.deepEqual([dl.widthMm,dl.heightMm,dl.verticalMm,dl.dimensionSource],[124,490,44.45,'cad']);
  assert.equal(byKey.get('Thorlabs:T1225QK').widthMm,1200);
  assert.equal(byKey.get('Thorlabs:KM100').dimensionSource,'cad');
  assert.ok(!byKey.get('Thorlabs:WPQ05M-1030').name.includes('<br'));
  assert.ok(byKey.get('Thorlabs:KM100').priceCents>0);
  const mount = byKey.get('Newport:M-U100');
  if (!mount.priceCheckedAt) assert.equal(mount.priceCents,0);
  const offline = enrich(dl,{},data.publishedAt);
  assert.equal(offline.priceCents,dl.priceCents);
  assert.equal(offline.priceCheckedAt,dl.priceCheckedAt);
  const locked = enrich({...dl,priceLocked:true,priceCents:100},{Newport:{DL325:{priceCents:500,priceCheckedAt:'2099-01-01',status:'priced'}}},data.publishedAt);
  assert.equal(locked.priceCents,100);
});

test('older cached checks cannot overwrite a fresh price during an offline rebuild', () => {
  const row = byKey.get('Thorlabs:BA1/M');
  const fresh = enrich(row,{Thorlabs:{'BA1/M':{
    priceCents:1234,priceCheckedAt:'2099-01-01',attemptedAt:'2099-01-01',status:'priced',
  }}},data.publishedAt);
  const next = enrich(fresh,{Thorlabs:{'BA1/M':{
    priceCents:1111,priceCheckedAt:'2000-01-01',attemptedAt:'2000-01-02',status:'unpriced',
  }}},data.publishedAt);
  assert.equal(next.priceCents,1234);
  assert.equal(next.priceCheckedAt,'2099-01-01');
  assert.ok(!next.priceUnavailable);
});

test('exact Newport USD amounts refresh on demand, wrong models and currencies never do', async () => {
  const request = new Request('https://example.org/api/optics/price?supplier=Newport&sku=DL325');
  const quote = (modelNumber,currencyIso) => async () => Response.json({modelNumber,price:{value:999.19,currencyIso}});
  const response = await serveCatalogPrices(request,null,async (url, options) => {
    assert.equal(options.headers.Accept,'application/json');
    assert.match(options.headers['User-Agent'],/LabTools/);
    return quote('DL325','USD')();
  });
  assert.equal((await response.json()).priceCents,99919);
  assert.equal((await newportUS('DL325',quote('DL125','USD'))).status,'unmatched');
  assert.equal((await newportUS('DL325',quote('DL325','EUR'))).status,'unpriced');
  assert.equal((await serveCatalogPrices(new Request(request.url+'&sku=U100-A2K'),null,quote('DL325','USD'))).status,400);
});

test('multiple Thorlabs SKUs share one request and missing amounts stay unavailable',async () => {
  let calls=0;
  const request = new Request('https://example.org/api/optics/price?sku=BB1-E03&sku=KM100&sku=KM100');
  const result = await serveCatalogPrices(request,null,async () => {
    calls++;
    return Response.json({data:{products:{items:[{code:'KM100',price:{list:{amount:44.78}}}]}}});
  });
  const items = await result.json();
  assert.equal(items.length,2);
  assert.equal(calls,1);
  assert.equal(items.find(x=>x.sku==='KM100').priceCents,4478);
  assert.ok(items.find(x=>x.sku==='BB1-E03').error);
});
