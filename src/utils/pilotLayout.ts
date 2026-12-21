import { DEFAULT_TABLE_CONFIG, type AssemblyItem, type LayoutState } from '../types'
import { pilotParts } from './pilot'

// One of each test SKU. The mount intentionally shares a hole with the support.
export function pilotLayout(): LayoutState {
  const table = DEFAULT_TABLE_CONFIG
  function item(name: string): AssemblyItem {
    const component = pilotParts.find(part => part.partNumber === name)
    return { type: component ? 'component' : 'assembly', refId: component?.id ?? name, quantity: 1 }
  }
  function place(label: string, holeCol: number, holeRow: number) {
    const { type, refId } = item(label)
    return { type, refId, label, id: 'demo-' + label.replace('/', '-'), holeCol, holeRow, rotation: 0,
      x: table.borderMarginMm + holeCol * table.holeSpacingMm,
      y: table.borderMarginMm + holeRow * table.holeSpacingMm }
  }
  return {
    version: 1, table, components: pilotParts, beamPaths: [],
    assemblies: [
      { id: 'Post pair', name: 'Post pair', notes: '', items: [item('PH50/M'), item('TR50/M')] },
      { id: 'Base and post', name: 'Base and post', notes: '', items: [item('BA1/M'), item('Post pair')] },
    ],
    placements: [
      place('Base and post', 9, 8), place('KM100CP/M', 9, 8),
      place('BA1S/M', 16, 5), place('BA2/M', 22, 5), place('TR30/M', 28, 5),
      place('TR40/M', 16, 11), place('PH40/M', 22, 11), place('PH75/M', 28, 11),
    ],
  }
}
