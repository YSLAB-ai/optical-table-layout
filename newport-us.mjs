// Public US product records use a double dash in place of "/" in model URLs.
export async function newportUS(sku, fetcher = fetch) {
  if (!/^[0-9A-Z_+. /-]{1,64}$/.test(sku) || sku === '.' || sku === '..') throw new Error('Invalid model');
  const id = encodeURIComponent(sku.replaceAll('/', '--'));
  const url = 'https://api.p1.mks.com/occ/v2/newport/products/' + id +
    '?fields=code,modelNumber,price&lang=en&curr=USD';
  const response = await fetcher(url, { headers: {
    Accept: 'application/json', 'Accept-Language': 'en-US', 'User-Agent': 'LabTools/1.0 (+https://labtools.studio/optics-layout/)',
  }, signal: AbortSignal.timeout(12000) });
  if (response.status === 404) return {status:'unmatched'};
  if (response.status === 400) {
    // A missing model and a vendor-side error may both use HTTP 400.
    const body = await response.json().catch(() => null);
    if (body?.errors?.some(e => /unknownidentifier|notfound/i.test(e.type))) return {status:'unmatched'};
    throw new Error('Newport HTTP 400');
  }
  if (!response.ok) throw new Error('Newport HTTP ' + response.status);
  const product = await response.json();
  if ((product.modelNumber || product.code)?.toUpperCase() !== sku) return {status:'unmatched'};
  const price = product.price;
  const cents = Math.round(price?.value * 100);
  if (price?.currencyIso !== 'USD' || typeof price.value !== 'number' ||
      !Number.isSafeInteger(cents) || cents < 1) return {status:'unpriced'};
  return {status:'priced', priceCents:cents, priceCheckedAt:new Date().toISOString()};
}
