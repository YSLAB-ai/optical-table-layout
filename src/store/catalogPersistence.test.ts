import { afterEach, describe, expect, it } from 'vitest'
import type { Component, LayoutState } from '../types'
import { DEFAULT_TABLE_CONFIG } from '../types'
import { computeBom } from '../utils/bom'
import { hasPublishedCatalogHydrationTargets, serializeLayoutForPersistence, useStore } from './index'

const mount: Component = {
  id: 'snapshot-thorlabs-km100cp-m',
  partNumber: 'KM100CP/M',
  name: 'Kinematic mirror mount',
  supplier: 'Thorlabs',
  category: 'Mirror Mounts',
  widthMm: 25,
  heightMm: 25,
  anchorOffsetX: 0,
  anchorOffsetY: 0,
  color: '#243045',
  url: 'https://www.thorlabs.com/item/KM100CP_M',
  priceCents: 8961,
  notes: '',
  specs: {},
  source: { kind: 'snapshot', vendor: 'Thorlabs' },
  reviewStatus: 'needs_review',
  isBuiltIn: true,
}

function layout(part: Component): LayoutState {
  return {
    version: 1,
    table: DEFAULT_TABLE_CONFIG,
    components: [part],
    assemblies: [],
    placements: [{
      type: 'component', id: 'p1', refId: part.id, x: 225, y: 75, rotation: 45, label: 'M1',
    }],
    beamPaths: [],
  }
}

function bom() {
  const { placements, components, assemblies } = useStore.getState()
  return computeBom(placements, components, assemblies)
}

describe('catalog parts in saved layouts', () => {
  afterEach(() => useStore.setState(useStore.getInitialState()))

  it('retains full-index parts on reload, even when the index is offline or missing the SKU', () => {
    useStore.getState().addComponent(mount)
    useStore.getState().addPlacement(layout(mount).placements[0]!)
    const saved = serializeLayoutForPersistence(useStore.getState())
    useStore.getState().replaceLayout(saved)
    expect(hasPublishedCatalogHydrationTargets(useStore.getState().components)).toBe(true)
    expect(bom()).toMatchObject([{ partNumber: mount.partNumber, unitCents: mount.priceCents }])
    useStore.getState().hydratePublishedCatalogIndex([])
    expect(serializeLayoutForPersistence(useStore.getState())).toEqual(saved)
  })

  it('updates an assembly part price without changing saved dimensions, anchor or placement', () => {
    const saved = layout({ ...mount, anchorOffsetX: 3, anchorOffsetY: -4 })
    saved.assemblies = [{
      id: 'pair', name: 'Mirror pair', notes: '',
      items: [{ refId: mount.id, type: 'component', quantity: 2 }],
    }]
    saved.placements[0] = { ...saved.placements[0]!, refId: 'pair', type: 'assembly' }
    useStore.getState().replaceLayout(saved)
    const priceCheckedAt = '2026-12-05T00:00:00Z'
    useStore.getState().hydratePublishedCatalogIndex([{
      ...mount, priceCents: 9234, priceCheckedAt, widthMm: 42, heightMm: 50,
    }])
    const next = serializeLayoutForPersistence(useStore.getState())
    expect(next.placements).toEqual(saved.placements)
    expect(next.assemblies).toEqual(saved.assemblies)
    expect(next.components).toMatchObject([{
      widthMm: 25, heightMm: 25, anchorOffsetX: 3, anchorOffsetY: -4, priceCheckedAt,
    }])
    expect(bom()).toMatchObject([{ quantity: 2, totalCents: 18468 }])
  })

  it('keeps the latest verified price when a static or incomplete index arrives later', () => {
    const priceCheckedAt = '2026-12-07T10:00:00Z'
    useStore.getState().replaceLayout(layout({ ...mount, priceCents: 9150, priceCheckedAt }))
    for (const published of [
      mount,
      { ...mount, priceCheckedAt: '2026-12-06T12:00:00Z' },
      { ...mount, priceCents: 0, priceCheckedAt: '2026-12-08T12:00:00Z' },
    ]) {
      useStore.getState().hydratePublishedCatalogIndex([published])
      expect(bom()[0]?.unitCents).toBe(9150)
    }
    useStore.getState().hydratePublishedCatalogIndex([
      { ...mount, priceCheckedAt: '2026-12-08T12:00:00Z' },
    ])
    expect(bom()[0]?.unitCents).toBe(mount.priceCents)
  })

  it('preserves locked prices, including manually priced product-link imports', () => {
    for (const part of [
      { ...mount, priceCents: 8000, priceLocked: true },
      {
        ...mount, id: 'import-thorlabs-km100cp-m', isBuiltIn: false, priceCents: 8000,
        source: { kind: 'imported' as const, vendor: 'Thorlabs', importedFromUrl: mount.url },
      },
    ]) {
      useStore.getState().replaceLayout(layout(part))
      useStore.getState().hydratePublishedCatalogIndex([mount])
      expect(bom()).toMatchObject([{ unitCents: 8000 }])
      expect(serializeLayoutForPersistence(useStore.getState()).components[0]?.priceLocked).toBe(true)
    }
  })
})
