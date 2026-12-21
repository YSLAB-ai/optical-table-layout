// Offline transformation. Prices come only from exact matches in the US caches.
// With no local cache, existing checked fields are retained and geometry is rebuilt.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { getPilotGeometry } from './vendor/pilot-geometry.mjs';
import { thorlabsGeometry } from './vendor/thorlabs-geometry.mjs';
import { newportGeometry } from './vendor/newport-geometry.mjs';
import { localCadGeometry } from './vendor/local-cad-geometry.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const app = fileURLToPath(new URL('..', import.meta.url));
const generated = app + 'src/data/generated/';
const source = app + 'public/catalog/vendorCatalogIndex.json';
const read = async path => JSON.parse(await readFile(path,'utf8'));
const cache = name => read(app + '.catalog-cache/' + name + '.json').catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return {};
});
const identity = x => x.supplier + ':' + x.partNumber;
const isPositive = value => Number.isSafeInteger(value) && value > 0;

const symbols = {
  Aring:'Å', Delta:'Δ', Omega:'Ω', Oslash:'Ø', alpha:'α', amp:'&', beta:'β', deg:'°',
  epsilon:'ε', ge:'≥', geq:'≥', gt:'>', infin:'∞', lambda:'λ', le:'≤', lt:'<',
  micro:'µ', middot:'·', mu:'μ', nbsp:' ', ohm:'Ω', percnt:'%', pi:'π', plusmn:'±',
  quot:'"', radic:'√', rdquo:'”', reg:'®', sup2:'²', tau:'τ', theta:'θ', trade:'™',
};
function plain(value) {
  if (typeof value !== 'string' || !/[<&]/.test(value)) return value;
  return value.replace(/<!--.*?-->/g,'').replace(/>\s*<\/\d+(?:\.\d+)?>/g,'')
    .replace(/&#(174|185|956)(?![0-9;])/g,(_,d)=>String.fromCodePoint(Number(d)))
    .replace(/<br &gt;([^>]*?)\s*\/>/gi, ' $1')
    .replace(/<sup>([-+0-9]+)<\/sup>/gi, (_, s) =>
      s.replace(/[-+0-9]/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'['0123456789-+'.indexOf(c)]))
    .replace(/<sub>([0-9]+)<\/sub>/gi, (_, s) => s.replace(/\d/g,c=>'₀₁₂₃₄₅₆₇₈₉'[c]))
    .replace(/<\/?(?:br|p)\b[^>]*>/gi,' ')
    .replace(/<\/?(?:sub|sup|a|span|b|font|quickview|nobr)\b[^>]*>/gi,'')
    .replace(/&#(\d{1,6});/g,(_,digits)=>String.fromCodePoint(Number(digits)))
    .replace(/&(\w+);/g,(all,name)=>Object.hasOwn(symbols,name)?symbols[name]:all)
    .replace(/\s+/g,' ').trim();
}

export function dimensions(row) {
  let dims;
  if (row.supplier === 'Thorlabs') {
    const pilot = getPilotGeometry(row.partNumber, row.name);
    if (pilot.basis !== 'partial') {
      const {basis,detail,...rest} = pilot;
      dims = {...rest, dimensionSource:basis, dimensionNote:detail};
    } else {
      const title = thorlabsGeometry(row);
      dims = (/^TR\d+/.test(row.partNumber) && title) || localCadGeometry(row) || title;
    }
  } else if (row.supplier === 'Newport') {
    dims = localCadGeometry(row) || newportGeometry(row);
  }
  // Retain the previous drawing for uncertain parts, never label it a physical measurement.
  if (!dims) return row.dimensionSource ? {} : { dimensionSource:'schematic' };
  if (![dims.widthMm,dims.heightMm,dims.verticalMm ?? 1].every(n => n > 0 && n <= 10000))
    throw new Error('Impossible dimension ' + identity(row));
  return {verticalMm:undefined,...dims};
}

export function enrich(row, prices, asOf) {
  const next = {...row, name:plain(row.name), notes:plain(row.notes),
    specs:Object.fromEntries(Object.entries(row.specs ?? {}).map(([k,v])=>[k,plain(v)]))};
  Object.assign(next, dimensions(next));
  const entry = prices[row.supplier]?.[row.partNumber];
  if (row.supplier === 'Thorlabs' && row.url?.startsWith('https://www.thorlabs.com/item/'))
    next.url = row.url.replace(/(\/item\/)(.*)$/, (_, path, id) => path + id.toUpperCase());
  if (row.supplier === 'Newport' && row.url?.includes('/f/')) {
    // A family landing page cannot identify an orderable variant.
    next.priceCents = 0;
    next.priceUnavailable = true;
  }
  if (row.supplier === 'Thorlabs' && row.partNumber === 'POLARIS-K1E3')
    next.url = 'https://www.thorlabs.com/item/POLARIS-K1E3';
  if (row.supplier === 'Newport' && row.partNumber === 'M-U100' && !row.priceCheckedAt) {
    // This synthetic entry came from a parser fixture. It is not a vendor quote.
    next.priceCents = 0;
    next.name = 'M-U100';
    next.specs = {};
    next.category = 'Other';
  }
  const newer = Date.parse(entry?.priceCheckedAt) > (Date.parse(row.priceCheckedAt) || 0);
  if (!row.priceLocked && newer && isPositive(entry.priceCents)) {
    next.priceCents = entry.priceCents;
    next.priceCheckedAt = entry.priceCheckedAt;
    delete next.priceAsOf;
  }
  if (entry && !row.priceLocked && !(Date.parse(entry.attemptedAt) < Date.parse(row.priceCheckedAt))) {
    if (entry.status === 'priced') delete next.priceUnavailable;
    else next.priceUnavailable = true;
  }
  if (isPositive(next.priceCents) && !next.priceCheckedAt && !next.priceLocked)
    next.priceAsOf ??= asOf;
  return next;
}

export function coverage(rows) {
  return Object.fromEntries([...new Set(rows.map(x=>x.supplier))].map(vendor=>{
    const parts = rows.filter(x=>x.supplier===vendor);
    const count = fn => parts.filter(fn).length;
    return [vendor,{
      total:parts.length,
      checked:count(x=>x.priceCheckedAt && !x.priceUnavailable && isPositive(x.priceCents)),
      retained:count(x=>(!x.priceCheckedAt || x.priceUnavailable) && isPositive(x.priceCents)),
      unpriced:count(x=>!isPositive(x.priceCents)),
      nominal:count(x=>['title','spec'].includes(x.dimensionSource)),
      cad:count(x=>x.dimensionSource==='cad'),
      schematic:count(x=>x.dimensionSource==='schematic'),
      faceOnly:count(x=>/unmounted optic face|face only/i.test(x.dimensionNote)),
    }];
  }));
}

// Discovery is staged outside public/, so a partial crawl cannot remove reviewed records.
export function mergeDiscoveries(current, discovered = []) {
  const rows = new Map(current.map(x=>[identity(x), x]));
  for (const row of discovered) {
    if (!rows.has(identity(row))) rows.set(identity(row), row);
  }
  return [...rows.values()];
}

export async function populateCatalog(freshThorlabs = {}) {
  const [base, discoveries, pilot, Thorlabs, Newport, oldQuick] = await Promise.all([
    read(source), cache('discovered'), read(generated+'pilot.json'), cache('thorlabs-us'), cache('newport-us'),
    read(generated+'quickParts.json').catch(e=>{ if (e.code !== 'ENOENT') throw e; return {}; })
  ]);
  Object.assign(Thorlabs, freshThorlabs);
  const normalized = mergeDiscoveries(base.components, discoveries.components)
    .map(row=>enrich(row,{Thorlabs,Newport},row.priceAsOf ?? discoveries.publishedAt ?? base.publishedAt));
  const summary = coverage(normalized);
  console.table(summary);
  const data = {...base,
    counts: {...base.counts, thorlabsCatalog:summary.Thorlabs.total, newportCatalog:summary.Newport.total,
      total:normalized.length, enriched: normalized.filter(x=>x.priceCheckedAt || x.dimensionSource !== 'schematic').length},
    coverage:summary, components:normalized};
  const byId = new Map(normalized.map(x=>[identity(x),x]));
  const ids = new Set(normalized.map(x=>x.id));
  if (base.components.length > normalized.length || ids.size !== normalized.length ||
      base.components.some(x=>byId.get(identity(x))?.id!==x.id) ||
      summary.Thorlabs.checked < 0.85*summary.Thorlabs.total ||
      summary.Newport.unpriced > 0.08*summary.Newport.total ||
      normalized.some(x=>!Number.isSafeInteger(x.priceCents) || x.priceCents<0 || !x.url))
    throw Error('Catalog validation failed. Keeping previous files.');
  const quick = {};
  for (const [supplier, file] of [['Newport','newport'],['Thorlabs','thorlabs']]) {
    const src = await readFile(app+'src/data/'+file+'.ts','utf8');
    const local = Array.from(src.matchAll(/base\(\s*'[^']+',\s*'([^']+)'/g),x=>x[1]);
    if (local.length < 8) throw Error('Cannot identify bundled parts');
    for (const sku of [...local, ...(supplier==='Thorlabs'?['POLARIS-K1E3']:['M-U100'])]) {
      const key = supplier+':'+sku;
      const record = byId.get(key);
      if (record) quick[key] = record;
      else {
        const match = (supplier==='Newport'?Newport:Thorlabs)[sku];
        quick[key] = {priceCents:match?.priceCents || oldQuick[key]?.priceCents || 0,
          priceCheckedAt:match?.priceCheckedAt ?? oldQuick[key]?.priceCheckedAt,
          dimensionSource:'schematic'};
      }
    }
  }
  const sample = pilot.map(row=>byId.get(identity(row)));
  if (sample.some(x=>!x?.priceCents || !x.priceCheckedAt)) throw Error('Missing pilot record');
  if (process.argv.includes('--dry-run')) return;
  if (JSON.stringify(data) !== JSON.stringify(base)) data.publishedAt = new Date().toISOString();
  // One JSON line per item makes version diffs reviewable.
  const text = JSON.stringify({...data, components:undefined}).slice(0,-1) +
    ',"components":[\n' + normalized.map(x=>JSON.stringify(x)).join(',\n') + '\n]}\n';
  const files = [
    [source,text],
    [generated+'quickParts.json',JSON.stringify(quick,null,2)+'\n'],
    [generated+'pilot.json',JSON.stringify(sample,null,2)+'\n'],
  ];
  for (const [path,contents] of files) {
    JSON.parse(contents);
    await writeFile(path+'.tmp',contents);
  }
  for (const [path] of files) await rename(path+'.tmp',path);
}
if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) await populateCatalog();
