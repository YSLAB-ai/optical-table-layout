import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useStore } from '../store'
import type { Component } from '../types'
import { loadPublishedCatalogIndex } from '../utils/catalogIndex'
import ProductLinkImportModal from './ProductLinkImportModal'

vi.mock('../utils/catalogIndex', () => ({ loadPublishedCatalogIndex: vi.fn() }))
const load = vi.mocked(loadPublishedCatalogIndex)
const part: Component = {
  ...useStore.getInitialState().components[0],
  supplier: 'Newport', partNumber: '9020NF', name: 'Optical rail',
  priceCents: 5300, priceAsOf: '2026-04-04', priceCheckedAt: undefined, priceUnavailable: false,
  widthMm: 19.1, heightMm: 304.8, verticalMm: 4.6, dimensionSource: 'spec',
  url: 'https://www.newport.com/p/9020NF',
}
const index = { publishedAt: '2026-04-04', components: [part] }
const add = () => screen.getByRole('button', { name: 'Add To Library' })
const enter = (field: string, value: string) =>
  fireEvent.change(screen.getByLabelText(field), { target: { value } })
function detect(url: string) {
  enter('Product URL', url)
  fireEvent.click(screen.getByRole('button', { name: 'Detect' }))
}

describe('import by manufacturer link', () => {
  afterEach(() => {
    useStore.setState(useStore.getInitialState())
    load.mockReset()
  })

  it('links an exact Newport SKU and preserves a dated price and physical dimensions', async () => {
    load.mockResolvedValueOnce(index)
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(await screen.findByText(/Manufacturer specifications/)).toBeVisible()
    expect(screen.getByText(/2026-04-04/)).toBeVisible()
    expect(screen.getByLabelText('Depth')).toHaveValue(304.8)
    fireEvent.click(add())
    expect(useStore.getState().components.at(-1)).toMatchObject({
      partNumber: '9020NF', widthMm: 19.1, heightMm: 304.8, verticalMm: 4.6,
      priceCents: 5300, priceAsOf: '2026-04-04', priceLocked: false, dimensionSource: 'spec',
    })
  })

  it('preserves a manual quote, custom footprint and notes when a Thorlabs match returns', async () => {
    load.mockResolvedValueOnce({ ...index, components: [
      { ...part, supplier: 'Thorlabs', partNumber: 'TR60/M', url: 'https://www.thorlabs.com/item/TR60_M' },
    ] })
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    enter('Price', '47.60')
    detect('https://www.thorlabs.com/item/TR60_M')
    enter('Width', '38')
    enter('Notes', 'Special configuration')
    expect(await screen.findByText(/2026-04-04/)).toBeVisible()
    fireEvent.click(add())
    const imported = useStore.getState().components.at(-1)
    expect(imported).toMatchObject({
      supplier: 'Thorlabs', partNumber: 'TR60/M', priceCents: 4760, priceLocked: true,
      widthMm: 38, notes: 'Special configuration',
    })
    expect(imported?.dimensionSource).not.toBe('spec')
    expect(imported?.priceAsOf).toBeUndefined()
  })

  it('marks an unpriced schematic and keeps a manual zero price distinct from unknown', async () => {
    load.mockResolvedValueOnce({ ...index, components: [
      { ...part, priceCents: 0, priceUnavailable: true, dimensionSource: 'schematic' },
    ] })
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(await screen.findByText(/Schematic size only/)).toBeVisible()
    expect(screen.getByText(/No list price/)).toBeVisible()
    expect(screen.getByLabelText('Price')).toHaveAttribute('placeholder', 'USD')
    enter('Price', '0')
    fireEvent.click(add())
    expect(useStore.getState().components.at(-1)).toMatchObject({ priceLocked: true, priceCents: 0 })
  })

  it('prevents duplicates without loading the full catalog', () => {
    useStore.setState({ components: [part] })
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(screen.getByText(/already in the library/)).toBeVisible()
    expect(add()).toBeDisabled()
    expect(load).not.toHaveBeenCalled()
  })

  it('does not borrow a price from a different vendor or a partial SKU and supports manual entry', async () => {
    load.mockResolvedValueOnce({ ...index, components: [
      { ...part, supplier: 'Thorlabs' }, { ...part, partNumber: '9020NF-M' },
    ] })
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(await screen.findByText(/No exact catalog match/)).toBeVisible()
    expect(screen.getByLabelText('Price')).toHaveAttribute('placeholder', 'USD')
    expect(add()).toBeEnabled()
  })

  it('does not attach a stale detected link to a different part', async () => {
    load.mockResolvedValueOnce(index)
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(await screen.findByText(/2026-04-04/)).toBeVisible()
    enter('Part Number', '9020NF-M')
    fireEvent.click(add())
    expect(useStore.getState().components.at(-1)).toMatchObject({ partNumber: '9020NF-M', url: '' })
  })

  it('ignores late results after editing the part number and permits offline retries', async () => {
    let resolve!: (value: typeof index) => void
    const promise = new Promise<typeof index>((done) => { resolve = done })
    load.mockReturnValueOnce(promise).mockRejectedValueOnce(new Error('offline'))
    render(<ProductLinkImportModal onClose={vi.fn()} />)
    detect(part.url)
    expect(add()).toBeDisabled()
    enter('Part Number', 'MyPart')
    await act(async () => resolve(index))
    expect(screen.getByLabelText('Name')).toHaveValue('MYPART')
    detect('https://www.newport.com/p/XYZ')
    expect(await screen.findByText(/Catalog unavailable/)).toBeVisible()
    expect(add()).toBeEnabled()
  })
})
