import test from 'node:test'
import assert from 'node:assert/strict'
import { localCadGeometry } from '../scripts/vendor/local-cad-geometry.mjs'

function size(partNumber, supplier = 'Thorlabs') {
  const result = localCadGeometry({ supplier, partNumber })
  assert.equal(result?.dimensionSource, 'cad')
  assert.match(result.dimensionNote, /STEP/)
  return [result.widthMm, result.heightMm, result.verticalMm]
}

test('only exact part and supplier matches use the local mechanical estimates', () => {
  for (const row of [
    undefined, {}, { partNumber: 'KM100' },
    { supplier: 'Newport', partNumber: 'KM100' },
    { supplier: 'Thorlabs', partNumber: 'KM100/M' },
    { supplier: 'Thorlabs', partNumber: 'KM05' },
    { supplier: 'Thorlabs', partNumber: 'PT1' },
    { supplier: 'Newport', partNumber: 'DL325-S' },
  ]) assert.equal(localCadGeometry(row), null)
  for (const partNumber of ['BA1/M', 'BA1S/M', 'BA2/M', 'KM100CP/M',
    'PH40/M', 'PH50/M', 'PH75/M', 'TR30/M', 'TR40/M', 'TR50/M']) {
    assert.equal(localCadGeometry({ supplier: 'Thorlabs', partNumber }), null)
  }
})

test('installed envelopes include mount controls and separate the axis normal to the bench', () => {
  assert.deepEqual(size('KM100'), [52.5, 39.4, 52.5])
  assert.deepEqual(size('KM05CP/M'), [34.6, 22.3, 34.6])
  assert.deepEqual(size('K5X1'), [65.1, 53.3, 65.1])
  assert.deepEqual(size('PH30/M'), [25, 32.9, 30])
  assert.deepEqual(size('SMR1/M'), [30.5, 10.2, 37.4])
  assert.deepEqual(size('PDB425A-AC'), [88, 99, 38])
  assert.deepEqual(size('CCM1-PBS251/M'), [38.1, 38.1, 38.1])
  assert.deepEqual(size('BB1-E03'), [25.4, 25.4, 6])
})

test('stage envelopes distinguish travel, body and flexible cabling', () => {
  assert.deepEqual(size('PT1/M'), [76.2, 176.8, 20.32])
  assert.deepEqual(size('XR25P/M'), [128.5, 97.2, 23])
  assert.deepEqual(size('DL325', 'Newport'), [124, 490, 44.45])
  assert.deepEqual(size('M-360-90', 'Newport'), [70.7, 71.2, 111.76])
  assert.deepEqual(size('UBBR2.5-5S', 'Newport'), [82.8, 79.5, 82.8])
  const row = { supplier: 'Newport', partNumber: 'DL325' }
  const first = localCadGeometry(row)
  assert.match(first.dimensionNote, /excluding cables/)
  first.heightMm = 325
  assert.equal(localCadGeometry(row).heightMm, 490)
})
