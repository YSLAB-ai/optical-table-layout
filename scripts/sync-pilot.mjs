import catalog from '../public/catalog/vendorCatalogIndex.json' with { type: 'json' };
import { populateCatalog } from './populate-optics.mjs';
import { pilotSkus } from '../pilot-prices.mjs';
import { thorlabsUS } from '../thorlabs-us.mjs';
import { getPilotGeometry } from './vendor/pilot-geometry.mjs';

const quotes = {};
const prices = await thorlabsUS(pilotSkus, fetch, 30000);
for (const sku of pilotSkus) {
  const matches = catalog.components.filter(x => x.supplier === 'Thorlabs' && x.partNumber === sku);
  if (matches.length !== 1) throw Error('Missing or ambiguous matching SKU ' + sku);
  const row = matches[0];
  const geometry = getPilotGeometry(sku, row.name);
  if (geometry.basis === 'partial') throw Error('Recheck geometry ' + sku);
  const priceCents = prices.get(sku);
  if (!priceCents) throw Error('No price for ' + sku);
  const priceCheckedAt = new Date().toISOString();
  quotes[sku] = { priceCents, priceCheckedAt, attemptedAt: priceCheckedAt, status: 'priced' };
  console.log(sku, '$' + (priceCents / 100).toFixed(2), geometry.widthMm, 'x', geometry.heightMm, geometry.basis);
}
// All ten quotes passed validation. Keep search, the quick shelf and the pilot in sync.
await populateCatalog(quotes);
