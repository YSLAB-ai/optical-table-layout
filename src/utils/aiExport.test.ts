// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { DEFAULT_TABLE_CONFIG, type LayoutState } from '../types'
import { guideURL, makeAiPackage, onlinePrompt } from './aiExport'

describe('LabTools AI package', () => {
  it('keeps the prompt project-independent and the ZIP self-contained', async () => {
    const layout: LayoutState = {
      version: 1, table: DEFAULT_TABLE_CONFIG, placements: [], components: [],
      assemblies: [{ id: 'A', items: [], name: 'Spare', notes: 'Private μm dimensions' }],
      beamPaths: [{
        id: 'b', label: 'Probe', wavelengthNm: 1030, color: '#c00', powerMw: null,
        lineStyle: 'solid', polarization: 'V', points: [{ x: 15, y: 25 }, { x: 70, y: 25 }],
      }],
    }
    const before = JSON.stringify(layout)
    const zip = makeAiPackage(layout)
    const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
    expect(JSON.stringify(layout)).toBe(before)
    expect(JSON.parse(strFromU8(files['layout.json']))).toEqual(layout)
    expect(guideURL).toBe('/ai/blender.md')
    expect(onlinePrompt).toContain(import.meta.env.VITE_BLENDER_GUIDE_URL || 'https://labtools.studio/ai/blender.md')
    expect(onlinePrompt).not.toContain('Private')
    expect(strFromU8(files['START-HERE.txt'])).toContain('blender.md')
    expect(strFromU8(files['LICENSE.txt'])).toContain('PolyForm Noncommercial License 1.0.0')
    const instructions = strFromU8(files['blender.md'])
    expect(instructions).not.toContain('https://labtools.studio/ai/')
    const links = [...instructions.matchAll(/\]\(\.\/([^)]+)\)/g)]
    expect(links).toHaveLength(6)
    for (const [, file] of links) expect(files[file]?.length).toBeGreaterThan(0)
  })
})
