import { describe, expect, it } from 'vitest'

import { DEFAULT_TABLE_CONFIG, type Component, type LayoutState } from '../types'
import {
  buildCatalogKey,
  getPopularShelfItems,
  normalizeComponent,
  rankCatalogSearchResults,
  relinkLayoutToCatalog,
} from './catalog'

const builtInComponent = normalizeComponent({
  id: 'snapshot-thorlabs-polaris-k1e3',
  partNumber: 'POLARIS-K1E3',
  name: 'POLARIS-K1E3 E-Series Kinematic Mirror Mount',
  supplier: 'Thorlabs',
  category: 'Mirror Mounts',
  widthMm: 50,
  heightMm: 50,
  anchorOffsetX: 0,
  anchorOffsetY: 0,
  color: '#2a1a3a',
  url: 'https://www.thorlabs.com/newgrouppage9.cfm?pn=POLARIS-K1E3',
  priceCents: 26500,
  notes: '',
  specs: {},
  source: {
    kind: 'snapshot',
    vendor: 'Thorlabs',
  },
  reviewStatus: 'published',
  isBuiltIn: true,
} satisfies Component)

const km100 = normalizeComponent({
  id: 'tl-km100',
  partNumber: 'KM100',
  name: '1" Kinematic Mirror Mount',
  supplier: 'Thorlabs',
  category: 'Mirror Mounts',
  widthMm: 38,
  heightMm: 38,
  anchorOffsetX: 0,
  anchorOffsetY: 0,
  color: '#2a1a3a',
  url: 'https://www.thorlabs.com/thorproduct.cfm?partnumber=KM100',
  priceCents: 18950,
  notes: '',
  specs: {},
  source: {
    kind: 'catalog',
    vendor: 'Thorlabs',
  },
  reviewStatus: 'published',
  isBuiltIn: true,
} satisfies Component)

const newportMount = normalizeComponent({
  id: 'nw-u100-a2k',
  partNumber: 'U100-A2K',
  name: '1" Kinematic Mirror Mount',
  supplier: 'Newport',
  category: 'Mirror Mounts',
  widthMm: 44,
  heightMm: 44,
  anchorOffsetX: 0,
  anchorOffsetY: 0,
  color: '#2a1a3a',
  url: 'https://www.newport.com/p/U100-A2K',
  priceCents: 22500,
  notes: '',
  specs: {},
  source: {
    kind: 'catalog',
    vendor: 'Newport',
  },
  reviewStatus: 'published',
  isBuiltIn: true,
} satisfies Component)

describe('buildCatalogKey', () => {
  it('builds a stable catalog key from vendor and part number', () => {
    expect(buildCatalogKey('Thorlabs', 'POLARIS-K1E3')).toBe(
      'thorlabs:polaris-k1e3',
    )
  })
})

describe('getPopularShelfItems', () => {
  it('returns curated popular subsets for Thorlabs and Newport shelves', () => {
    const components = [builtInComponent, km100, newportMount]

    expect(
      getPopularShelfItems(components, 'Thorlabs').map(
        (component) => component.partNumber,
      ),
    ).toContain('KM100')
    expect(
      getPopularShelfItems(components, 'Thorlabs').map(
        (component) => component.partNumber,
      ),
    ).not.toContain('POLARIS-K1E3')
    expect(
      getPopularShelfItems(components, 'Newport').map(
        (component) => component.partNumber,
      ),
    ).toContain('U100-A2K')
  })
})

describe('rankCatalogSearchResults', () => {
  it('ranks exact part-number matches above name-only matches', () => {
    const ranked = rankCatalogSearchResults(
      [
        km100,
        normalizeComponent({
          ...km100,
          id: 'name-only',
          partNumber: 'X1',
          name: 'KM100 adapter plate',
        }),
      ],
      'KM100',
    )

    expect(ranked[0]?.id).toBe('tl-km100')
  })
})

describe('relinkLayoutToCatalog', () => {
  it('matches the actual part and preserves newer dated estimates even with a stale saved key', () => {
    const saved = { ...km100, source: { ...km100.source, catalogKey: builtInComponent.source.catalogKey },
      priceCents: 10000, priceAsOf: '2026-08-01', id: 'saved' }
    const layout: LayoutState = {
      version: 1, table: DEFAULT_TABLE_CONFIG, components: [saved], assemblies: [], beamPaths: [],
      placements: [{ id: 'p', type: 'component', refId: 'saved', x: 0, y: 0, rotation: 0, label: '' }],
    }
    const catalog = [builtInComponent, { ...km100, priceAsOf: '2026-04-01' }]
    const preserved = relinkLayoutToCatalog(layout, catalog)
    expect(preserved.components[0].priceCents).toBe(10000)
    expect(preserved.components[0].source.catalogKey).toBe(km100.source.catalogKey)
    const relinked = relinkLayoutToCatalog(layout, [builtInComponent, { ...km100, priceAsOf: '2026-09-01' }])
    expect(relinked.placements[0].refId).toBe(km100.id)
  })

  it('drops obsolete family estimates and preserves locked quotes', () => {
    const current: Component = { ...km100, supplier: 'Newport', partNumber: 'SERIES',
      id: 'new', url: 'https://www.newport.com/f/series', priceCents: 0, priceUnavailable: true }
    const layout: LayoutState = {
      version: 1, table: DEFAULT_TABLE_CONFIG, assemblies: [], beamPaths: [],
      components: [{ ...current, id: 'saved', priceCents: 500 }],
      placements: [{ id: 'p', type: 'component', refId: 'saved', x: 0, y: 0, rotation: 0, label: '' }],
    }
    expect(relinkLayoutToCatalog(layout,[current]).placements[0].refId).toBe('new')
    layout.components[0].priceLocked = true
    expect(relinkLayoutToCatalog(layout,[current]).components[0].priceCents).toBe(500)
  })

  it('removes legacy starter prices only when the amount matches the undated example', () => {
    const current: Component = { ...km100, partNumber: 'PH05', id: 'tl-ph05', priceCents: 0 }
    const layout: LayoutState = {
      version: 1, table: DEFAULT_TABLE_CONFIG, assemblies: [], beamPaths: [],
      components: [{ ...current, priceCents: 1070 }],
      placements: [{ id: 'p', type: 'component', refId: current.id, x: 0, y: 0, rotation: 0, label: '' }],
    }
    expect(relinkLayoutToCatalog(layout,[current]).components).toEqual([])
    layout.components[0].priceCents = 1030
    expect(relinkLayoutToCatalog(layout,[current]).components[0].priceCents).toBe(1030)
  })

  it('relinks a saved imported/catalog component to the latest built-in catalog entry', () => {
    const savedComponent: Component = {
      ...builtInComponent,
      id: 'saved-component-1',
      priceCents: 19900,
      isBuiltIn: false,
      source: {
        ...builtInComponent.source,
        kind: 'imported',
      },
    }

    const layout: LayoutState = {
      version: 1,
      table: DEFAULT_TABLE_CONFIG,
      components: [savedComponent],
      assemblies: [],
      placements: [
        {
          id: 'p1',
          type: 'component',
          refId: 'saved-component-1',
          x: 25,
          y: 25,
          rotation: 0,
          label: 'POLARIS-K1E3',
        },
      ],
      beamPaths: [],
    }

    const result = relinkLayoutToCatalog(layout, [builtInComponent])

    expect(result.components).toEqual([])
    expect(result.placements[0]?.refId).toBe('snapshot-thorlabs-polaris-k1e3')

    const annotated = { ...savedComponent, name: 'Pump steering', notes: 'Leave room for the iris' }
    const updated = relinkLayoutToCatalog({ ...layout, components: [annotated] }, [builtInComponent])
    expect(updated.placements[0]?.refId).toBe(annotated.id)
    expect(updated.components[0]).toMatchObject({
      name: annotated.name, notes: annotated.notes, priceCents: builtInComponent.priceCents,
    })
  })
})
