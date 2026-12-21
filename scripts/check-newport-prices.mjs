import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as pause } from 'node:timers/promises';
import { newportUS } from '../newport-us.mjs';

const data = JSON.parse(await readFile(new URL('../public/catalog/vendorCatalogIndex.json', import.meta.url)));
const newport = data.components.filter(p=>p.supplier==='Newport');
const urgent = ['DL325','M1-PK','M1-RA','U100-A2K','M-U100','UBBR2.5-5S','M-360-90','SP-1','SP-2','SP-3','U200-A2K','MT-RS','PH-1','PH-2','05BC16PB.2'];
const skus = [...new Set([...urgent, ...newport.filter(p=>!p.url?.includes('/f/') && (!p.priceCents || process.argv.includes('--all'))).map(p=>p.partNumber)])];
const dir = fileURLToPath(new URL('../.catalog-cache', import.meta.url));
await mkdir(dir, {recursive:true});
const file = dir + '/newport-us.json';
const prices = JSON.parse(await readFile(file, 'utf8').catch(e => {
  if (e.code !== 'ENOENT') throw e;
  return '{}';
}));
const pending = skus.filter(s => !(Date.parse(prices[s]?.attemptedAt) > Date.now()-86400000));
let failures = 0;
async function check(sku) {
  try {
    const result = await newportUS(sku);
    prices[sku] = {...prices[sku], ...result, attemptedAt:new Date().toISOString()};
    failures = 0;
  } catch (e) {
    console.warn(sku,e.message);
    if (/HTTP (401|403|429)/.test(e.message) || ++failures >= 5) throw e;
  }
}
for (let i = 0; i < pending.length; i += 3) {
  if (i) await pause(1500);
  await Promise.all(pending.slice(i,i+3).map(async (sku,index) => {
    await pause(index*800);
    await check(sku);
  }));
  await writeFile(file+'.tmp',JSON.stringify(prices));
  await rename(file+'.tmp',file);
  if (i % 12 === 0) console.log(Object.keys(prices).length,'checked');
}
console.log(Object.keys(prices).length,'checked');
