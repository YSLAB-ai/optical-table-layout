import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useStore } from '../store'
import { pilotLayout } from '../utils/pilotLayout'
import { applyPrice, pilotParts, productUrl, publishedPart } from '../utils/pilot'
import { parseProductUrl } from '../utils/vendorImport'
import { computeBom } from '../utils/bom'
import { buildBomCsv } from '../utils/export'
import BomStrip from './BomStrip'
import ComponentLibrary from './ComponentLibrary'

const base = pilotParts[0]!
const quote = { supplier: 'Thorlabs', sku: base.partNumber, currency: 'USD' as const, priceCents: 880,
  priceCheckedAt: new Date(Date.parse(base.priceCheckedAt!) + 60000).toISOString() }

afterEach(() => {
  document.querySelector('meta[name="optics-live-prices"]')?.remove()
  vi.unstubAllGlobals()
  useStore.setState(useStore.getInitialState())
})

describe('Thorlabs pilot', () => {
  it('shows links and distinguishes CAD estimates from nominal footprints', () => {
    render(<ComponentLibrary />)
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'BA1/M' } })
    expect(screen.getByRole('link', {name: 'BA1/M'})).toHaveAttribute('href', base.url)
    expect(screen.getByText('25 × 75 mm')).toBeVisible()
    expect(screen.getByText('Nominal')).toBeVisible()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'KM100CP/M' } })
    expect(screen.getByText('CAD estimate')).toBeVisible()
    expect(productUrl('javascript:alert(1)')).toBeUndefined()
    expect(parseProductUrl(base.url)?.partNumber).toBe('BA1/M')
    expect(parseProductUrl('https://thorlabs.com.example.org/item/BA1_M')?.supplier).toBeNull()
  })

  it('retains all ten SKUs through a third level of nesting and reopening the demo', () => {
    const layout = pilotLayout()
    const initial = computeBom(layout.placements, layout.components, layout.assemblies)
    expect(initial).toHaveLength(10)
    useStore.getState().replaceLayout(layout)
    const revision = useStore.getState().layoutRevision
    useStore.getState().convertHoleStackToAssembly(layout.placements[1]!.id, 'Complete stack')
    const { placements, assemblies, components } = useStore.getState()
    expect(placements).toHaveLength(7)
    expect(assemblies[2]?.items.map(item => item.type)).toEqual(['assembly', 'component'])
    expect(computeBom(placements, components, assemblies)).toEqual(initial)
    useStore.getState().replaceLayout(layout)
    expect(useStore.getState().layoutRevision).toBe(revision + 1)
  })

  it('skips manual, unrelated and outdated prices', () => {
    for (const part of [{...base, priceLocked: true}, {...base, supplier:'Other'},
      {...base, priceCheckedAt: quote.priceCheckedAt}, {...base, source: { kind: 'drawn' as const, vendor: 'Thorlabs' }}]) {
      expect(applyPrice(part, quote)).toBe(part)
    }
    const unrelated = {...base, partNumber:'BA1', widthMm: 15}
    expect(publishedPart(unrelated).widthMm).toBe(15)
  })

  it('uses saved prices without calling a backend on static hosts', () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    useStore.getState().replaceLayout(pilotLayout())
    useStore.setState({ showBomDrawer: true })
    render(<BomStrip />)
    expect(screen.getByText('Saved prices · USD')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Refresh prices' })).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('refreshes a nested BOM without resizing, preserves the last price on failure and exports missing prices as blanks', async () => {
    const flag = document.createElement('meta')
    flag.name = 'optics-live-prices'
    document.head.append(flag)
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(quote))
      .mockResolvedValueOnce(Response.json({...quote, sku: 'BA1'}))
    vi.stubGlobal('fetch', fetcher)
    const unknown = {...base, id:'other', supplier:'Custom', partNumber:'Other', priceCents:0, priceCheckedAt:undefined}
    const fixed = {...base, id:'manual', partNumber:'PH50/M', priceCents:1200, priceLocked:true}
    useStore.setState({
      components: [{ ...base, widthMm:17, anchorOffsetX: 2 }, unknown, fixed],
      assemblies: [
        { id:'pair', name:'Pair', notes:'', items:[{type:'component', refId:base.id, quantity:2}] },
        { id:'kit', name:'Kit', notes:'', items:[
          {type:'assembly', refId:'pair', quantity:2}, {type:'component', refId:unknown.id, quantity:1},
          {type:'component', refId:fixed.id, quantity:1},
        ] },
      ],
      placements: [{id:'p', type:'assembly', refId:'kit', x:45,y:20,rotation:30,label:''}],
      showBomDrawer:true,
    })
    render(<BomStrip />)
    expect(await screen.findByText('Priced subtotal: $47.20')).toBeVisible()
    expect(screen.getByText('1 unpriced line')).toBeVisible()
    expect(screen.getByText('Manual')).toBeVisible()
    expect(fetcher).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name:'Refresh prices' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/Check failed/))
    expect(fetcher.mock.calls[1]?.[0]).toContain('refresh=1')
    const { placements, components, assemblies } = useStore.getState()
    expect(components[0]).toMatchObject({priceCents:880, widthMm:17, anchorOffsetX:2})
    expect(placements[0]).toMatchObject({x:45,y:20,rotation:30})
    const csv = buildBomCsv(computeBom(placements, components, assemblies))
    expect(csv).toContain('4,8.80,35.20,' + base.url)
    expect(csv).toContain('1,,,' + unknown.url + ',')
  })
})
