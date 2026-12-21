import ProductLink from './ProductLink'
import type { DragEvent } from 'react'

import type { Component } from '../types'

interface Props {
  component: Component
  showVendorBadge?: boolean
  showSearchMeta?: boolean
}

export default function ComponentItem({
  component,
  showVendorBadge = false,
  showSearchMeta = false,
}: Props) {
  const description = component.name === component.partNumber && component.notes ? component.notes : component.name
  const price = component.priceCents > 0 || component.priceLocked
    ? '$' + (component.priceCents / 100).toFixed(2) : 'Unpriced'
  const faceOnly = /face only|unmounted optic face/i.test(component.dimensionNote ?? '')
  const schematic = component.dimensionSource === 'schematic' || (!component.dimensionSource && component.isBuiltIn)
  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    event.dataTransfer.setData('componentId', component.id)
    event.dataTransfer.setData('componentJson', JSON.stringify(component))
    event.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className={`group flex cursor-grab select-none gap-2 px-3 hover:bg-[#2a2a3a] active:cursor-grabbing ${
        showSearchMeta ? 'items-start py-2' : 'items-center py-1.5'
      }`}
      title={[description, price, component.priceCheckedAt || component.priceAsOf, component.dimensionNote].filter(Boolean).join(' · ')}
    >
      <div
        className="h-3 w-3 flex-shrink-0 rounded-sm border border-white/10"
        style={{ background: component.color }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[11px] text-[#b5c4de]">
            <ProductLink url={component.url} partNumber={component.partNumber} />
          </span>
          {component.dimensionSource && (
            <span className="ml-auto shrink-0 text-[10px] tabular-nums text-[#96d9a9]">{price}</span>
          )}
        </div>
        <div
          className={`mt-0.5 truncate ${
            showSearchMeta ? 'text-[10px] text-[#adbbd0]' : 'text-[9px] text-[#8997ad]'
          }`}
        >
          {description}
        </div>
        {showSearchMeta ? (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-[#94a8bf]">
            {showVendorBadge ? (
              <span className="rounded border border-[#314766] bg-[#182130] px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-[#8fb5dc]">
                {component.supplier}
              </span>
            ) : null}
            {schematic ? <span>Size unverified</span> : (
              <>
                <span>{component.widthMm} × {component.heightMm} mm</span>
                <span>{faceOnly ? 'Face only' : component.dimensionSource === 'cad' ? 'CAD estimate'
                  : component.dimensionSource === 'title' ? 'Nominal'
                    : component.dimensionSource === 'spec' ? 'Spec' : component.category}</span>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
