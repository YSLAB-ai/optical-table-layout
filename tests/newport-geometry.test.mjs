import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { newportGeometry } from '../scripts/vendor/newport-geometry.mjs'

const url = new URL('../public/catalog/vendorCatalogIndex.json', import.meta.url)
const records = JSON.parse(readFileSync(url, 'utf8')).components.filter(row => row.supplier === 'Newport')
const parts = new Map(records.map(row => [row.partNumber, row]))
function lookup(sku) {
  assert.ok(parts.has(sku), 'Missing Newport fixture ' + sku)
  return newportGeometry(parts.get(sku))
}

function verify(sku, expected, note, source = 'spec') {
  const result = lookup(sku)
  assert.ok(result, 'Missing dimensions for ' + sku)
  assert.deepEqual([result.widthMm, result.heightMm, result.verticalMm], expected, sku)
  assert.match(result.dimensionNote, note, sku)
  assert.equal(result.dimensionSource, source, sku)
}

test('Newport plan dimensions keep upright height distinct from length and diameter', () => {
  verify('SP-1', [12.7, 12.7, 25.4], /Upright post/)
  verify('M-SA2-04X12', [100, 300, 12.7], /Tabletop/)
  verify('INT1-36-6-A', [914.4, 1828.8, 152.4], /Tabletop/)
  verify('9020NF', [19.1, 304.8, 4.6], /body width/)
  verify('450P', [38.1, 25.4, 9.525], /plate/)
  verify('M-ND01-A', [64, 38, 35], /base/)
  verify('N-LGP-173', [455.9, 44.2, 44.2], /Horizontal laser tube/)
  verify('ESP301-1N', [429.5, 320, 76.2], /enclosure/)
  verify('LE-100', [16, 51, 25], /enclosure/)
})

test('bare optics are explicitly labeled and retain full face size rather than clear aperture', () => {
  verify('10RP02-02', [25.4, 25.4, 7.92], /Unmounted optic face/)
  verify('10D20AL.2', [25.4, 25.4, 6], /Unmounted optic face/)
  verify('05LF10-1064', [12.7, 12.7, 7.62], /Unmounted optic face/)
  verify('10CGA-400', [25.4, 25.4, 1.1], /Unmounted optic face/)
  verify('02BC17MB.1', [6.35, 6.35, 6.35], /Unmounted beamsplitter cube/)
  verify('10E20AL.2', [25.4, 35.9, 6], /Unmounted optic face/)
  verify('13E20DM.10', [33.02, 46.7, 9.4], /Unmounted optic face/, 'title')
  verify('MSCN010', [50.8, 50.8, undefined], /Unmounted optic face/, 'title')
})

test('skip travel, apertures, spacing, supported optic diameter, multicomponent kits and conflicting fields', () => {
  for (const sku of ['DL325', 'UBBR2.5-5S', 'M-360-90', 'U100-A2K', 'MT-RS', 'FS-C',
    'AL2-U100', 'INT3-46-12-A', 'M-RS2000-412-24', 'ESP302-2N']) {
    assert.equal(lookup(sku), null, sku)
  }
  for (const [notes, specs] of [
    ['Mirror Mount', { Diameter: '25.4 mm', 'Optic Size': 'Ø25.4 mm' }],
    ['Optical Post Holder', { Diameter: '12.7 mm', Height: '50 mm' }],
    ['Optical Post', { Type: 'Optical Support Post w/ Base', Diameter: '38.1 mm', Height: '610 mm' }],
    ['Bandpass Filter', { 'Clear Aperture': '25.4 mm', Thickness: '1.5 mm' }],
    ['Motion Controller', { Dimensions: '38 x 45 x 100 mm' }],
    ['Cube Beamsplitter', { Size: '25 × 30 × 25 mm' }],
    ['Optical Table', { Length: '500', Width: '200' }],
    ['Movable Stage', { 'Platform Size': '76 x 50 mm', 'Travel Range': '250 mm' }],
    ['Optical Post', { Diameter: '12.7 mm or 25 mm', Height: '50 mm' }],
    ['Optical Rail', { Width: '25.4 mm', Length: '50 to 100 mm' }],
    ['Base Plate', { Width: '0 mm', Length: '200 mm' }],
    ['Baseplate', { Width: '30 mm', Length: '20 m' }],
    ['Dielectric Mirror', { Diameter: '25 mm', 'Mirror Size': 'Ø50 mm' }],
  ]) assert.equal(newportGeometry({ supplier: 'Newport', notes, specs }), null, notes)
})

test('explicit units and orientation work with mixed notation', () => {
  assert.equal(newportGeometry({
    notes: 'Optical Post', url: 'https://www.newport.com/f/post-family',
    specs: { Diameter: '12.7 mm', Height: '75 mm' },
  }), null)
  const first = newportGeometry({ notes: 'Top Plate', specs: { Dimensions: '2.5" × 10 cm × 2 mm' } })
  assert.deepEqual([first.widthMm, first.heightMm, first.verticalMm], [63.5, 100, 2])
  const second = newportGeometry({ notes: 'LED Light Source', specs: { Dimensions: '168 (L) x 70 (W) x 103 (H) mm' } })
  assert.deepEqual([second.widthMm, second.heightMm, second.verticalMm], [70, 168, 103])
})

test('published Newport catalog yields valid dimensions and provenance, with no vendor crossovers', () => {
  const counts = { spec: 0, title: 0, z: 0 }
  for (const row of records) {
    const result = newportGeometry(row)
    if (!result) continue
    assert.ok(result.dimensionNote)
    assert.ok(['spec', 'title'].includes(result.dimensionSource))
    counts[result.dimensionSource]++
    if (result.verticalMm !== undefined) counts.z++
    for (const value of [result.widthMm, result.heightMm, result.verticalMm ?? 1]) {
      assert.ok(Number.isFinite(value) && value > 0 && value <= 10000, row.partNumber)
    }
    assert.equal(newportGeometry({ ...row, supplier: 'Thorlabs' }), null)
  }
  assert.ok(counts.spec > 3000)
  assert.ok(counts.z > 2500)
})
