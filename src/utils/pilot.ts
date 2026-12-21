import snapshot from '../data/generated/pilot.json'
import type { Component } from '../types'
import { normalizeComponent } from './catalog'

export const pilotParts = (snapshot as Component[]).map(normalizeComponent)
const bySku = new Map(pilotParts.map(part => [part.partNumber, part]))

export function pilotPart(supplier: string, partNumber: string) {
  return supplier === 'Thorlabs' ? bySku.get(partNumber.trim().toUpperCase()) : undefined
}

// Overlay only fresh catalog results. Saved drawings retain their original footprints.
export function publishedPart(part: Component) {
  return pilotPart(part.supplier, part.partNumber) ?? normalizeComponent(part)
}

export function productUrl(value?: string) {
  if (!value) return undefined
  try {
    const parsed = new URL(value)
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : undefined
  } catch {
    return undefined
  }
}

export function linkedSku(part: Component) {
  if (part.priceLocked || part.source?.kind === 'drawn' || part.url?.includes('/f/')) return undefined
  if (part.supplier !== 'Thorlabs' && part.supplier !== 'Newport') return undefined
  const sku = part.partNumber.trim().toUpperCase()
  return /^[0-9A-Z_+. /–-]{1,64}$/.test(sku) ? sku : undefined
}

export interface PriceCheck {
  supplier: string
  sku: string
  currency: 'USD'
  priceCents: number
  priceCheckedAt: string
}

const pending = new Map<string, Promise<PriceCheck[]>>()

export function checkPrices(supplier: string, skus: string[], manual: boolean) {
  const params = new URLSearchParams({ supplier })
  for (const sku of skus) params.append('sku', sku)
  if (manual) params.set('refresh', '1')
  const key = params.toString()
  const existing = pending.get(key)
  if (existing) return existing
  const check = fetch('/api/optics/price?' + key, { signal: AbortSignal.timeout(16000) })
    .then(async response => {
      if (!response.ok) return []
      const data = await response.json()
      const rows: PriceCheck[] = Array.isArray(data) ? data : [data]
      return rows.filter(row => row?.supplier === supplier && skus.includes(row.sku) &&
        row.currency === 'USD' && Number.isSafeInteger(row.priceCents) && row.priceCents > 0 &&
        Number.isFinite(Date.parse(row.priceCheckedAt)))
    })
    .finally(() => pending.delete(key))
  pending.set(key, check)
  return check
}

export function applyPrice(part: Component, quote?: PriceCheck) {
  if (!quote || part.supplier !== quote.supplier || linkedSku(part) !== quote.sku ||
      Date.parse(part.priceCheckedAt ?? part.priceAsOf ?? '') >= Date.parse(quote.priceCheckedAt)) return part
  return { ...part, priceCents: quote.priceCents, priceCheckedAt: quote.priceCheckedAt,
    priceUnavailable: undefined, priceAsOf: undefined }
}
