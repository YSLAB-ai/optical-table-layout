import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as pause } from 'node:timers/promises';
import { thorlabsUS } from '../thorlabs-us.mjs';

const data = JSON.parse(await readFile(new URL('../public/catalog/vendorCatalogIndex.json', import.meta.url)));
const skus = [...new Set([...data.components.filter(x => x.supplier === 'Thorlabs').map(x => x.partNumber), 'PH05', 'ID08'])];
const dir = fileURLToPath(new URL('../.catalog-cache', import.meta.url));
await mkdir(dir, {recursive:true});
const file = dir + '/thorlabs-us.json';
const prices = JSON.parse(await readFile(file, 'utf8').catch(e => {
  if (e.code !== 'ENOENT') throw e;
  return '{}';
}));
const minDate = Date.now() - 86400000;
const todo = skus.filter(s => !(Date.parse(prices[s]?.attemptedAt) >= minDate) ||
  (process.argv.includes('--retry-missing') && prices[s]?.status === 'unmatched'));
console.log('US catalog check:', todo.length, 'of', skus.length, 'products');
const size = 2000;
for (let i = 0; i < todo.length; i += size) {
  const group = todo.slice(i,i+size);
  if (i > 0) await pause(30500);
  let matches;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      matches = await thorlabsUS(group, fetch, 30000);
      if (group.length >= 100 && matches.size < group.length * 0.4) throw new Error('Unexpected low match rate ' + matches.size);
      break;
    } catch (error) {
      if (attempt === 2 || /HTTP 4/.test(error.message)) throw error;
      console.warn(error.message, 'retrying after backoff');
      await pause(30500 * (attempt + 1));
    }
  }
  const now = new Date().toISOString();
  for (const sku of group) {
    const cents = matches.get(sku);
    prices[sku] = cents
      ? {priceCents:cents, priceCheckedAt:now, attemptedAt:now, status:'priced'}
      : {...prices[sku], attemptedAt:now, status:matches.has(sku) ? 'unpriced' : 'unmatched'};
  }
  await writeFile(file+'.tmp', JSON.stringify(prices));
  await rename(file+'.tmp',file);
  console.log(i + group.length, 'checked,', matches.size, 'matched,', [...matches.values()].filter(Boolean).length, 'priced in batch');
}
console.log('Current US list prices:',skus.filter(s=>prices[s]?.status==='priced').length);
