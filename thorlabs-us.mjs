// Shared by the offline catalog builder and the on-demand price route.
const query = `query ListPrices($filter:String!, $take:Int!) {
  products(storeId:"Thorlabs-Website", currencyCode:"USD", cultureName:"en-US",
           filter:$filter, first:$take) {
    items { code price { list { amount } } }
  }
}`;

export function readListPrices(items, requested) {
  const wanted = new Set(requested);
  const results = new Map();
  for (const {code, price} of items) {
    const sku = code?.trim().toUpperCase();
    if (!wanted.has(sku)) continue;
    const amount = price?.list?.amount;
    const cents = Math.round(amount * 100);
    // Reject ambiguous results, quote-only items and missing or malformed prices.
    results.set(sku, !results.has(sku) && typeof amount === 'number' &&
      Number.isSafeInteger(cents) && cents > 0 ? cents : null);
  }
  return results;
}

export async function thorlabsUS(skus, fetcher = fetch, timeout = 10000) {
  if (!skus.length || skus.length > 2000 || skus.some(s => !/^[0-9A-Z_+. /–-]{1,48}$/.test(s)))
    throw new Error('Invalid catalog batch');
  const filter = 'code:' + skus.map(s => JSON.stringify(s)).join(',');
  const response = await fetcher('https://www.thorlabs.com/graphql', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({query, variables: {filter, take: skus.length}}),
    signal: AbortSignal.timeout(timeout)
  });
  if (!response.ok) throw new Error('Vendor HTTP ' + response.status);
  const data = await response.json();
  if (data.errors?.length || !Array.isArray(data.data?.products?.items))
    throw new Error('Incomplete Thorlabs response');
  return readListPrices(data.data.products.items, skus);
}
