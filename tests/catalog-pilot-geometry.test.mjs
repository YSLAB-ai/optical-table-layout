import assert from 'node:assert/strict';
import test from 'node:test';
import { getPilotGeometry } from '../scripts/vendor/pilot-geometry.mjs';

function check(sku, name, basis, ...dimensions) {
  const result = getPilotGeometry(sku, name);
  assert.equal(result.basis, basis, sku);
  assert.deepEqual([result.widthMm, result.heightMm, result.verticalMm], dimensions, sku);
}

test('mounting bases keep thickness separate from their nominal footprint', () => {
  check('BA1/M', 'Mounting Base, 25 mm x 75 mm x 10 mm', 'title', 25, 75, 10);
  check('BA1S/M', 'Mounting Base, 25 mm × 58 mm × 10 mm', 'title', 25, 58, 10);
  check('BA2/M', 'Mounting Base, 50 mm x 75 mm x 10 mm', 'title', 50, 75, 10);
});

test('upright posts use the outside diameter in both plan axes', () => {
  for (const length of [30, 40, 50]) {
    check('TR' + length + '/M', 'Ø12.7 mm Optical Post, SS, M4 Setscrew, M6 Tap, L = ' + length + ' mm',
      'title', 12.7, 12.7, length);
  }
});

test('CAD envelopes include knobs and do not use post bore or optic diameter', () => {
  for (const length of [40, 50, 75]) {
    check('PH' + length + '/M', 'Ø12.7 mm Post Holder, Spring-Loaded Hex-Locking Thumbscrew, L=' + length + ' mm',
      'cad', 25, length === 40 ? 32.9 : 35.1, length);
  }
  check('KM100CP/M', 'Kinematic Mirror Mount for Ø1" Optics with Post-Centered Front Plate, M4 Taps',
    'cad', 58.2, 41.2, 58.2);
});

test('unknown SKU, missing title or contradictory details never inject a footprint', () => {
  for (const [sku, name] of [
    ['BA1/M', 'Mounting Base, 50 mm x 75 mm x 10 mm'],
    ['BA1/M', 'Mounting Base, 25 mm x 75 mm x 10 mm, 5 Pack'],
    ['PH50/M', 'Ø12.7 mm Post Holder, L=75 mm'],
    ['TR50/M', 'Ø12.7 mm Post Holder, L=50 mm'],
    ['TR75/M', 'Ø12.7 mm Optical Post, L=75 mm'],
    ['KM100CP/M', null],
    ['KM100/M', 'Kinematic Mirror Mount for Ø1" Optics'],
  ]) {
    const result = getPilotGeometry(sku, name);
    assert.equal(result.basis, 'partial');
    assert.equal(result.widthMm, undefined);
    assert.equal(result.heightMm, undefined);
  }
});
