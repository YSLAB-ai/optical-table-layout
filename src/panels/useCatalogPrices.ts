import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { applyPrice, checkPrices, type PriceCheck } from '../utils/pilot'
import type { BomLine } from '../utils/bom'

function plan(lines: BomLine[]) {
  const groups = new Map<string, Set<string>>()
  for (const { supplier, linkedSku } of lines) {
    if (!linkedSku) continue
    if (!groups.has(supplier)) groups.set(supplier, new Set())
    groups.get(supplier)!.add(linkedSku)
  }
  const batches: Array<[string, string[]]> = []
  for (const [supplier, group] of groups) {
    const limit = supplier === 'Thorlabs' ? 20 : 1
    const parts = [...group].sort()
    for (let i = 0; i < parts.length; i += limit) batches.push([supplier, parts.slice(i, i + limit)])
  }
  return batches
}

export function useCatalogPrices(lines: BomLine[]) {
  // Only the optional Node server enables the same-origin price route.
  const live = document.querySelector('meta[name="optics-live-prices"]') !== null
  const batches = live ? plan(lines) : []
  const key = JSON.stringify(batches)
  const [request, setRequest] = useState({ key: '', count: 0 })
  const [result, setResult] = useState({ key: '', count: 0, failed: [] as string[] })
  const count = request.key === key ? request.count : 0

  useEffect(() => {
    if (key === '[]') return
    let cancelled = false
    const queue: ReturnType<typeof plan> = JSON.parse(key)
    const failed: string[] = []
    async function run() {
      while (queue.length && !cancelled) {
        const [supplier, skus] = queue.shift()!
        const quotes = new Map<string, PriceCheck>()
        try {
          for (const q of await checkPrices(supplier, skus, count > 0)) quotes.set(q.sku, q)
        } catch { /* Offline. Keep the previously saved price. */ }
        if (cancelled) return
        for (const sku of skus) if (!quotes.has(sku)) failed.push(sku)
        const { components } = useStore.getState()
        const next = components.map(part => part.supplier === supplier
          ? applyPrice(part, quotes.get(part.partNumber.trim().toUpperCase())) : part)
        if (next.some((part, i) => part !== components[i])) useStore.setState({ components: next })
      }
    }
    void Promise.all([run(), run()]).then(() => {
      if (!cancelled) setResult({ key, count, failed })
    })
    return () => { cancelled = true }
  }, [key, count])

  const busy = batches.length > 0 && (result.key !== key || result.count !== count)
  return {
    live,
    available: batches.reduce((n, [, skus]) => n + skus.length, 0),
    busy,
    failed: busy ? [] : result.failed,
    refresh: () => setRequest({ key, count: count + 1 }),
  }
}
