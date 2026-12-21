import { useMemo, useRef, useState } from 'react'

import type { Component } from '../types'
import { loadPublishedCatalogIndex } from '../utils/catalogIndex'
import { pilotPart } from '../utils/pilot'
import { useStore } from '../store'
import {
  buildImportedComponent,
  findExistingImportedComponent,
  parseProductUrl,
  type ImportSupplier,
} from '../utils/vendorImport'

const dimensionLabels = {
  schematic: 'Schematic size only',
  cad: 'CAD estimate',
  spec: 'Manufacturer specifications',
  title: 'Nominal dimensions from product title',
}

interface Props {
  onClose: () => void
}

export default function ProductLinkImportModal({ onClose }: Props) {
  const addComponent = useStore((state) => state.addComponent)
  const components = useStore((state) => state.components)

  const [url, setUrl] = useState('')
  const [supplier, setSupplier] = useState<ImportSupplier>('Custom')
  const [partNumber, setPartNumber] = useState('')
  const [customName, setName] = useState<string>()
  const [customWidth, setWidthMm] = useState<string>()
  const [customDepth, setHeightMm] = useState<string>()
  const [lookup, setLookup] = useState<Component | 'loading' | 'missing' | 'offline' | null>(null)
  const request = useRef(0)
  const [price, setPrice] = useState('')
  const [notes, setNotes] = useState('')

  const parsed = useMemo(() => parseProductUrl(url), [url])
  const linked = typeof lookup === 'object' ? lookup : null
  const loading = lookup === 'loading'
  // Keep typed values independent from catalog defaults so a delayed response
  // cannot overwrite a quote, name or dimensions entered during detection.
  const name = customName ?? linked?.name ?? partNumber
  const widthMm = customWidth ?? String(linked?.widthMm || 25)
  const heightMm = customDepth ?? String(linked?.heightMm || 25)
  const asOf = linked?.priceCheckedAt ?? linked?.priceAsOf
  const matchesSize = linked && Number(widthMm) === linked.widthMm && Number(heightMm) === linked.heightMm
  const listed = linked && linked.priceCents > 0
  const validPrice = !price || (Number.isFinite(Number(price)) && Number(price) >= 0)
  const duplicate = useMemo(
    () => findExistingImportedComponent(components, supplier, partNumber),
    [components, partNumber, supplier],
  )

  function clearLookup() {
    request.current++
    setLookup(null)
  }

  async function applyDetectedValues() {
    if (!parsed?.supplier || !parsed.partNumber) return
    const { supplier: vendor, partNumber: sku } = parsed
    const id = ++request.current
    setSupplier(vendor)
    setPartNumber(sku)
    const local = findExistingImportedComponent(components, vendor, sku) ?? pilotPart(vendor, sku)
    if (local) {
      setLookup(local)
      return
    }

    setLookup('loading')
    try {
      const index = await loadPublishedCatalogIndex()
      if (id !== request.current) return
      const match = findExistingImportedComponent(index.components, vendor, sku)
      setLookup(match ?? 'missing')
    } catch {
      if (id === request.current) setLookup('offline')
    }
  }

  const handleImport = () => {
    const width = Number.parseFloat(widthMm)
    const height = Number.parseFloat(heightMm)
    const priceDollars = Number.parseFloat(price)

    if (!partNumber.trim() || !name.trim()) {
      return
    }

    if (!(width > 0) || !(height > 0)) {
      return
    }

    if (loading || duplicate || !validPrice) {
      return
    }

    const linkMismatch = parsed?.supplier && parsed.partNumber &&
      (parsed.supplier !== supplier || parsed.partNumber !== partNumber.trim().toUpperCase())
    const imported = buildImportedComponent(
      {
        supplier,
        partNumber,
        name,
        widthMm: width,
        heightMm: height,
        priceCents: Number.isFinite(priceDollars)
          ? Math.round(priceDollars * 100)
          : 0,
        url: linked?.url || (!linkMismatch && parsed?.normalizedUrl) || '',
        notes,
      },
      components,
    )
    if (linked) {
      imported.category = linked.category
      imported.specs = linked.specs
      imported.notes = notes.trim() || linked.notes || ''
      if (!price) {
        imported.priceLocked = false
        imported.priceCents = listed ? linked.priceCents : 0
        imported.priceCheckedAt = linked.priceCheckedAt
        imported.priceAsOf = linked.priceAsOf
        imported.priceUnavailable = linked.priceUnavailable || !listed
      }
    }
    if (price) imported.priceLocked = true
    if (linked && matchesSize) {
      imported.verticalMm = linked.verticalMm
      imported.dimensionNote = linked.dimensionNote
      imported.dimensionSource = linked.dimensionSource ?? 'schematic'
      imported.anchorOffsetX = linked.anchorOffsetX
      imported.anchorOffsetY = linked.anchorOffsetY
    } else if (customWidth === undefined && customDepth === undefined) {
      imported.dimensionSource = 'schematic'
      imported.dimensionNote = 'Placeholder, confirm top-view dimensions'
    }
    addComponent(imported)

    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-lg border border-[#445] bg-[#1e1e2e] p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-[#7eb8f7]">Import Product Link</h2>
            <p className="mt-1 text-[10px] text-[#9faac1]">
              Paste a Thorlabs, Newport, Coherent, or Light Conversion product URL.
              Select Detect to fill in available details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#334] bg-[#171724] px-2 py-1 text-[10px] text-[#8895ad]"
          >
            Close
          </button>
        </div>

        <div className="mb-4 space-y-2">
          <label className="text-[10px] uppercase tracking-wider text-[#9faac1]">
            Product URL
          </label>
          <div className="flex gap-2">
            <input
              aria-label="Product URL"
              type="url"
              value={url}
              onChange={(event) => {
                clearLookup()
                setUrl(event.target.value)
                if (lookup) {
                  setSupplier('Custom')
                  setPartNumber('')
                }
              }}
              placeholder="https://vendor.example/product/..."
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-3 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
            <button
              type="button"
              onClick={applyDetectedValues}
              disabled={loading || !parsed?.supplier || !parsed.partNumber}
              className="rounded border border-[#4a7a8a] bg-[#2a3a4a] px-3 py-2 text-[10px] text-[#7eb8f7] disabled:cursor-not-allowed disabled:border-[#334] disabled:bg-[#171724] disabled:text-[#8c9aba]"
            >
              {loading ? 'Checking…' : 'Detect'}
            </button>
          </div>
          <div className="text-[10px] text-[#8c9aba]">
            {parsed?.supplier && parsed.partNumber
              ? `${parsed.supplier} · ${parsed.partNumber}`
              : 'Use a product URL with a part number or enter details manually.'}
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-4">
          <Field label="Supplier">
            <select
              value={supplier}
              onChange={(event) => {
                clearLookup()
                setSupplier(event.target.value as ImportSupplier)
              }}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            >
              <option value="Custom">Custom</option>
              <option value="Thorlabs">Thorlabs</option>
              <option value="Newport">Newport</option>
              <option value="Coherent">Coherent</option>
              <option value="Light Conversion">Light Conversion</option>
            </select>
          </Field>

          <Field label="Part Number">
            <input
              type="text"
              value={partNumber}
              onChange={(event) => {
                clearLookup()
                setPartNumber(event.target.value.toUpperCase())
              }}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
          </Field>

          <Field label="Name">
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
          </Field>

          <Field label="Price">
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder={listed ? '$' + (linked.priceCents / 100).toFixed(2) + ' · linked' : 'USD'}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
          </Field>

          <Field label="Width">
            <input
              type="number"
              min="0"
              step="0.1"
              value={widthMm}
              onChange={(event) => setWidthMm(event.target.value)}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
          </Field>

          <Field label="Depth">
            <input
              type="number"
              min="0"
              step="0.1"
              value={heightMm}
              onChange={(event) => setHeightMm(event.target.value)}
              className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
            />
          </Field>
        </div>

        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Optional notes or any manually copied specs"
            className="w-full rounded border border-[#556] bg-[#2a2a3a] px-2 py-2 text-xs text-white focus:border-[#7eb8f7] focus:outline-none"
          />
        </Field>

        {duplicate ? (
          <div className="mt-4 rounded border border-[#5a3840] bg-[#22151a] px-3 py-2 text-[10px] text-[#d08b96]">
            A component with this supplier and part number is already in the library.
          </div>
        ) : null}

        <div role="status" className="mt-4 space-y-1 rounded border border-[#334] bg-[#171724] px-3 py-2 text-[11px] text-[#a7bad3]">
          {loading && <p>Looking up the exact part number…</p>}
          {lookup === 'offline' && <p>Catalog unavailable. Enter the details manually or try Detect again.</p>}
          {lookup === 'missing' && <p>No exact catalog match. Enter the details manually.</p>}
          {matchesSize ? (
            <p>{dimensionLabels[linked.dimensionSource ?? 'schematic']}
              {linked.dimensionNote && ' · ' + linked.dimensionNote}</p>
          ) : <p>Confirm top-view width and depth in mm.</p>}
          {linked && !duplicate && <p>{listed
            ? 'US list price $' + (linked.priceCents / 100).toFixed(2) + (asOf ? ' · ' + asOf.slice(0, 10) : '')
              + (linked.priceUnavailable ? ' · last known' : '')
            : 'No list price available'}</p>}
          {!duplicate && <p>{validPrice ? 'Enter a quote to lock the price.' : 'Enter a nonnegative price.'}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#445] bg-[#2a2a3a] px-4 py-2 text-xs text-[#aaa] transition-colors hover:bg-[#3a3a4a]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={
              loading || !validPrice ||
              !partNumber.trim() ||
              !name.trim() ||
              !(Number.parseFloat(widthMm) > 0) ||
              !(Number.parseFloat(heightMm) > 0) ||
              Boolean(duplicate)
            }
            className="rounded border border-[#7eb8f7] bg-[#2a3a4a] px-4 py-2 text-xs text-[#7eb8f7] transition-colors disabled:cursor-not-allowed disabled:border-[#334] disabled:bg-[#171724] disabled:text-[#8c9aba]"
          >
            Add To Library
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({
  children,
  label,
}: {
  children: React.ReactNode
  label: string
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-[#9faac1]">
        {label}
      </span>
      {children}
    </label>
  )
}
