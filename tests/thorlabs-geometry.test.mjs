import assert from 'node:assert/strict';
import test from 'node:test';
import { thorlabsGeometry } from '../scripts/vendor/thorlabs-geometry.mjs';

const row = (partNumber, name, category = 'Optomechanics') =>
  ({ supplier: 'Thorlabs', partNumber, name, category, widthMm: 25, heightMm: 25 });
const optic = (sku, title) => row(sku, title, 'Optics');

function size(component, width, depth, vertical) {
  const result = thorlabsGeometry(Object.freeze(component));
  assert.equal(result?.dimensionSource, 'title', component.partNumber);
  assert.deepEqual([result.widthMm, result.heightMm, result.verticalMm], [width, depth, vertical]);
  assert.ok(result.dimensionNote);
  return result;
}

test('mounting bases and shims separate thickness from footprint', () => {
  size(row('BA1L/M', 'Mounting Base, 25 mm x 115 mm x 10 mm'), 25, 115, 10);
  size(row('BA1SL', 'Mounting Base, 1" x 3" x 3/8"'), 25.4, 76.2, 9.525);
  size(row('BA2A3/M', 'Mounting Base with Alignment Pin Holes, 50 mm × 75 mm × 12.5 mm, M4 x 0.7 Tapped'), 50, 75, 12.5);
  size(row('BA2S5/M', 'Spacer, 50 mm x 75 mm, 6.25 mm Thick'), 50, 75, 6.25);
});

test('boards handle a shared final metric unit, mixed units and imperial fractions', () => {
  size(row('PBG51506', '<p>UltraLight Breadboard, 600 x 900 x 25 mm, M6 Taps</p>'), 600, 900, 25);
  size(row('T1225C', 'Nexus Optical Table, 1.2 m x 2.5 m x 210 mm, M6 x 1.0 Mounting Holes'), 1200, 2500, 210);
  const top = size(row('T1225QK', 'Nexus Optical Table with Sealed Holes, 1.2 m x 2.5 m x 310 mm, with 600 mm Tall Active Isolator Legs'), 1200, 2500, 310);
  assert.match(top.dimensionNote, /excluding isolator legs/);
  size(row('T36H', 'Nexus Optical Table, 3\' x 6\' x 8.3", 1/4"-20 Mounting Holes'), 914.4, 1828.8, 210.82);
  size(row('MB612F', 'Aluminum Breadboard, 6" x 12" x 1/2", 1/4"-20 Taps'), 152.4, 304.8, 12.7);
});

test('upright bodies use outside diameter, with labelled length or thickness on Z', () => {
  size(row('TR1.5', 'Ø1/2" Optical Post, SS, 8-32 Setscrew, 1/4"-20 Tap, L = 1.5"'), 12.7, 12.7, 38.1);
  size(row('TR50/M-JP', 'Ø12 mm Optical Post, SS, M4 Setscrew, M6 Tap, L = 50 mm'), 12, 12, 50);
  size(row('RS300/M', 'Ø25.0 mm Pillar Post, M6 Taps, L = 300 mm'), 25, 25, 300);
  size(row('TRP1M', 'Ø12 mm Post Spacer, #8 (M4) Clearance Hole, 1 mm Thick'), 12, 12, 1);
  size(row('PK2JA2P2', 'Discrete Piezo Stack, 75 V, 8.0 µm Displacement, 3 mm x 3 mm x 9 mm, Two Flat End Plates',
    'Motion Control'), 3, 3, 9);
});

test('bare optic is a labelled face only, with no assumed installed height', () => {
  const mirror = size(optic('BB1-E03', 'Ø1&quot; Broadband Dielectric Mirror, 750 - 1100 nm'), 25.4, 25.4);
  assert.match(mirror.dimensionNote, /unmounted optic face only/);
  size(optic('LA4600-AB', 'f = 100 mm, &#216;1/2" UVFS Plano-Convex Lens, ARC: 400 - 1100 nm'), 12.7, 12.7);
  size(optic('AX1205', '0.5°, Uncoated UVFS, Ø1/2" (Ø12.7 mm) Axicon'), 12.7, 12.7);
  size(optic('AC254-030-A', 'f = 30 mm, Ø1" Achromatic Doublet, ARC: 400 - 700 nm'), 25.4, 25.4);
  size(optic('LJ1144L2-C', 'f = 500 mm, H = 30.0 mm, L = 60 mm, N-BK7 Plano-Convex Cylindrical Lens'), 60, 30);
  size(optic('GE2550-0363', 'Echelle Grating, 31.6 Grooves/mm, 63° Blaze, 25 mm x 50 mm x 9.5 mm'), 25, 50);
});

test('glass faces and window sizes exclude holders and optical density', () => {
  const glass = size(optic('FGL590S', '2" Square OG590 Colored Glass Filter, 590 nm Longpass'), 50.8, 50.8);
  assert.match(glass.dimensionNote, /housing unverified/);
  size(optic('NE01B-A', 'Ø25 mm Neutral Density Filter, AR Coated: 350 - 700 nm, OD: 0.1'), 25, 25);
  size(row('VPW42', 'Ø1.5" UVFS Vacuum Window, Uncoated'), 38.1, 38.1);
  assert.equal(thorlabsGeometry(row('LCP', '60 mm Cage-Compatible Mount for 2" Square Filters')), null);
});

test('a beamsplitter cube requires a labelled side and no cage', () => {
  size(optic('BS004', '50:50 Non-Polarizing Beamsplitter Cube, 400 - 700 nm, 1/2"'), 12.7, 12.7, 12.7);
  size(optic('PBS105', '10 mm Polarizing Beamsplitter Cube, 700 - 1300 nm'), 10, 10, 10);
});

test('physical mount and ring diameters take precedence over optic diameter, bore and threading', () => {
  const mount = size(optic('WPQ05M-1030', 'Ø1/2" Zero-Order Quarter-Wave Plate, Ø1" Mount, 1030 nm'), 25.4, 25.4);
  assert.match(mount.dimensionNote, /mount face only/);
  size(optic('AHWP05M-980', '&#0216;1/2" Mounted Quartz Zero-Order Achromatic Half-Wave Plate, Ø1" Mount, 690 - 1200 nm'), 25.4, 25.4);
  size(row('AD1', 'Ø1" OD Adapter for Ø1/2" Optic, 0.25" Thick'), 25.4, 25.4, 6.35);
  size(row('SM1NT', 'SM1 (1.035"-40) Locking Ring, 1.25" Outer Diameter'), 31.75, 31.75);
  size(row('SM1A60', 'Externally SM1-Threaded Mounting Adapter with Ø0.7"(Ø17.8 mm) Bore and 1" Outer Diameter'), 25.4, 25.4);
  size(row('CP07', 'Ø2" Outer Diameter Round Cage Plate with SM1 Internal Thread'), 50.8, 50.8);
});

test('unknown, contradictory, accessory, mounted or ambiguous sizes stay unverified', () => {
  for (const item of [
    undefined, {}, { ...row('BA1L/M', 'Mounting Base, 25 mm x 115 mm x 10 mm'), supplier: 'Custom' },
    row('PH50/M', 'Ø12.7 mm Post Holder, Spring-Loaded Hex-Locking Thumbscrew, L=50 mm'),
    row('RS1P', 'Ø1" Pedestal Pillar Post, 1/4"-20 Taps, L = 1"'),
    row('TR1-P5', 'Ø1/2" Optical Post, SS, 8-32 Setscrew, 1/4"-20 Tap, L = 1", 5 Pack'),
    row('TFL1225', 'Laser Curtain Kit for 1.2 m x 2.5 m x 210 mm Nexus Optical Table'),
    row('PBI12108', 'Optical Breadboard - 5\' x 2\' x 4.3",Optical Breadboard - 1200 x 750 x 110mm'),
    row('BA1L/M', 'Mounting Base, 25 x 115 mm x 10 mm'),
    row('BA1L/M', 'Mounting Base, 25 mm x 0 mm x 10 mm'),
    row('KM100CP/M', 'Kinematic Mirror Mount for Ø1" Optics with Post-Centered Front Plate, M4 Taps'),
    optic('AC254-030-A-ML', 'f = 30 mm, Ø1" Achromatic Doublet, SM1-Threaded Mount'),
    optic('LA4600', 'f = 100 mm, Ø10 mm Clear Aperture UVFS Plano-Convex Lens'),
    optic('LA4600', 'f = 100 mm, Ø1/0" UVFS Plano-Convex Lens'),
    optic('AX1205', 'Ø1/2" (Ø30 mm) Axicon'),
    optic('WPQ05ME-1030', 'Ø1/2" Mounted Polymer Zero-Order Quarter-Wave Plate, SM05-Threaded Mount, 1030 nm'),
    row('AD1-2', 'Ø1" Mount Adapter for Ø2" Optic, 0.40" Thick'),
    row('SMR1/M', 'Ø1" Lens Mount with SM1 Internal Threads and No Retaining Lip, M4 Tap'),
    optic('PBS105', '30 mm Cage-Cube-Mounted Polarizing Beamsplitter Cube, 1064 nm, 8-32 Tap'),
    optic('FBH051000-10', 'Hard-Coated Bandpass Filter, Ø12.5 mm, CWL = 1000 nm, FWHM = 10 nm'),
  ]) assert.equal(thorlabsGeometry(item), null, item?.partNumber);
});
