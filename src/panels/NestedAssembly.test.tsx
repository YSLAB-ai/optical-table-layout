import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AssemblyEditorModal from '../modals/AssemblyEditorModal'
import { serializeLayoutForPersistence, useStore } from '../store'
import type { Assembly, Placement } from '../types'
import { computeBom } from '../utils/bom'
import PropertiesPanel from './PropertiesPanel'

const [post, holder, mirror] = useStore.getInitialState().components
const base: Assembly = {
  id: 'base',
  name: 'Adjustable base',
  notes: '',
  items: [
    { type: 'component', refId: post.id, quantity: 2 },
    { type: 'component', refId: holder.id, quantity: 1 },
  ],
}
const basePlacement: Placement = {
  id: 'p1', type: 'assembly', refId: base.id, x: 37.5, y: 37.5,
  holeCol: 0, holeRow: 0, rotation: 45, label: base.name,
}
const loose: Placement = {
  ...basePlacement, id: 'p2', type: 'component', refId: mirror.id,
  rotation: 0, label: mirror.partNumber,
}
const neighbor: Placement = { ...basePlacement, id: 'p3', holeCol: 1, x: 62.5 }

function bom() {
  const { placements, components, assemblies } = useStore.getState()
  return computeBom(placements, components, assemblies)
}

describe('nested assembly conversion on the optical table', () => {
  beforeEach(() => {
    useStore.setState({
      ...useStore.getInitialState(),
      assemblies: [base],
      placements: [basePlacement, loose, neighbor],
      selectedId: basePlacement.id,
      selectedType: 'placement',
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    useStore.setState(useStore.getInitialState())
  })

  it.each(['p1', 'p2'])('groups a subassembly and a loose part from %s without changing the BOM', (id) => {
    useStore.setState({ selectedId: id })
    const original = bom()
    const prompt = vi.spyOn(window, 'prompt').mockReturnValue('  Mirror stack ')
    const { unmount } = render(<PropertiesPanel />)
    expect(screen.getByText('Subassembly')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Make Assembly' }))
    expect(prompt).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Make Assembly' })).toBeNull()
    unmount()

    const state = useStore.getState()
    const parent = state.assemblies[1]
    expect(state.assemblies[0]).toEqual(base)
    expect(parent).toMatchObject({
      name: 'Mirror stack',
      items: [
        { type: 'assembly', refId: base.id, quantity: 1 },
        { type: 'component', refId: mirror.id, quantity: 1 },
      ],
    })
    expect(state.placements).toEqual([
      neighbor,
      { ...basePlacement, id: state.selectedId, refId: parent.id, label: parent.name },
    ])
    expect(bom()).toEqual(original)
    state.replaceLayout(JSON.parse(JSON.stringify(serializeLayoutForPersistence(state))))
    expect(useStore.getState().assemblies).toEqual([base, parent])
    expect(bom()).toEqual(original)
  })

  it('combines two copies of an assembly into one nested reference of quantity two', () => {
    useStore.setState({ placements: [basePlacement, { ...basePlacement, id: 'copy' }] })
    const original = bom()
    useStore.getState().convertHoleStackToAssembly('copy', 'Pair')
    const state = useStore.getState()
    expect(state.assemblies[1].items).toEqual([{ type: 'assembly', refId: base.id, quantity: 2 }])
    expect(state.placements).toHaveLength(1)
    expect(bom()).toEqual(original)
  })

  it('excludes the assembly being edited and all its ancestors to prevent cycles', () => {
    const child = { type: 'assembly' as const, refId: base.id, quantity: 1 }
    const parent = { ...base, name: 'Parent', id: 'parent', items: [child] }
    const grandparent = { ...base, name: 'Top', id: 'top', items: [{ ...child, refId: 'parent' }] }
    const sibling = { ...base, name: 'Other mount', id: 'other' }
    useStore.setState({ assemblies: [base, parent, grandparent, sibling] })
    render(<AssemblyEditorModal assemblyId={base.id} onClose={() => {}} />)
    const menu = screen.getByRole('combobox', { name: 'Add Sub-Assembly' })
    expect(within(menu).getAllByRole('option').map((o) => o.textContent)).toEqual(['None', 'Other mount'])
    expect(menu).toHaveValue(sibling.id)
    useStore.getState().updateAssembly(base.id, { items: [{ ...child, refId: grandparent.id }] })
    expect(useStore.getState().assemblies[0]).toEqual(base)
  })
})
