// Vendor STEP envelopes (mm), in the indicated installation pose. Keep the
// model file IDs for rechecking against the SKU's drawing / CAD download.
// For Thorlabs use the listed file stem + ".step" from the item's CAD assets.
// XYZ comments give original STEP axes for width, plan depth and vertical.
// Union the solids including controls in the supplied pose. Mesh extents are
// rounded out to 0.1 mm, retaining exact deck/spacer thickness where available.
// Round bodies use both transverse spans to avoid tessellation artifacts.
// These are static estimates, excluding travel, any separate supports and
// cable routing. Do not infer hole positions or beam height from the bounds.

const thorlabs = new Map()

function register(pose, rows) {
  for (const [sku, widthMm, heightMm, verticalMm, file] of rows) {
    if (thorlabs.has(sku)) throw new Error('Duplicate CAD part ' + sku)
    thorlabs.set(sku, {
      widthMm, heightMm, verticalMm, dimensionSource: 'cad',
      dimensionNote: pose + ' · STEP ' + file,
    })
  }
}

register('Upright optical mount with adjusters', [ // XZY
  ['K5X1', 65.1, 53.3, 65.1, 'ttn029290-e0w'],
  ['KM05/M', 29.5, 19, 29.5, '2369-e0w'],
  ['KM05CP/M', 34.6, 22.3, 34.6, 'ttn091120-e0w'],
  ['KM100T', 52.5, 44.9, 52.5, '6634-e0w'],
  ['KS1', 52.5, 42.5, 52.5, '1579-e0w'],
  ['PRM05GL5/M', 34.5, 34.2, 33.2, '8953-e0w'],
  ['LRM1', 38.1, 18.6, 38.2, 'ttn164828-e0w'],
  ['RSP05/M', 22.1, 11.5, 25.4, '6799-e0w'],
])

register('Upright optical mount with adjusters', [ // XYZ
  ['KM100', 52.5, 39.4, 52.5, '6628-e0w'],
  ['RSP1/M', 56.4, 15.5, 56, '0322-e0w'],
])

register('Upright with long side of optic horizontal', [ // ZXY
  ['KM2536', 66.7, 34.5, 66.7, 'ttn304435-e0w'],
])

register('Right-angle cage, vertical fold', [ // XYZ
  ['KCB1/M', 51.2, 48.3, 51.2, 'ttn034509-e0w'],
])

register('Upright lens mount', [ // XZY
  ['LMR1/M', 30.5, 10.2, 37.4, '0002-e0w'],
  ['SMR1/M', 30.5, 10.2, 37.4, '0665-e0w'],
])

register('Upright position only, check flip clearance', [ // XZY
  ['TRF90/M', 30.5, 12.7, 52.7, '12130-e0w'],
  ['RFM90', 58.5, 26.5, 24.7, 'ttn116900-e0w'],
  ['FM90/M', 25.5, 25.4, 23.4, '6658-e0w'],
])

register('Post vertical, thumbscrew included', [ // XZY
  ['PH30/M', 25, 32.9, 30, '23130-e0w'],
])

register('Upright iris with included post, without holder', [ // XZY
  ['ID12/M', 26.5, 12.7, 109.2, '0699-e0w'],
  ['ID25/M', 43.8, 12.7, 126.7, '0438-e0w'],
  ['ID25Z/M', 43.7, 12.7, 130.2, '13410-e0w'],
])

register('Cage cube, horizontal beam', [ // XZY
  ['CCM1-PBS251/M', 38.1, 38.1, 38.1, 'ttn040084-e0w'],
  ['CCM1-PBS253/M', 38.1, 38.1, 38.1, 'ttn040101-e0w'],
  ['CCM1-PBS25-405-HP/M', 38.1, 38.1, 38.1, 'ttn040107-e0w'],
])

register('Horizontal beam, supplied fittings, no cables', [ // XZY
  ['BT610/M', 40.2, 107.7, 50, '20965-e0w'],
  ['CS165CU/M', 43.7, 15, 47.3, 'itn004445-e0w'],
  ['PDB425A-AC', 88, 99, 38, 'mtn005466-e0w'],
  ['PDB450C-AC', 88, 99, 48.6, '21716-e0w'],
])

register('Filter wheel, horizontal beam, includes port covers', [ // ZXY
  ['FW102C', 203.4, 37.7, 126.5, '20242-e0w'],
])

register('Chopper head only, upright with wheel', [ // XZY
  ['MC2000', 101.6, 74.9, 125.1, 'ttn028151-e0w'],
])

register('Modulator installed on side, connector included', [ // YZX
  ['EO-AM-NR-C4', 31.8, 66.1, 40.1, 'eo-am-nr-c4-e0w'],
])

register('Bracket only, long axis horizontal', [ // XZY
  ['FT-EOMA', 31.8, 66.1, 42.3, '18623-e0w'],
])

register('Horizontal stage with controls, fixed pose', [ // XZY
  ['PT1/M', 76.2, 176.8, 20.32, '2864-e0w'],
  ['XR25P/M', 128.5, 97.2, 23, 'xr25p_m-right-e0w'],
  ['PY005/M', 60.1, 59, 27.305, 'ttn024799-e0w'],
])

register('Stage base, mounting face flat', [ // XZY
  ['PY005A1/M', 88.9, 46.1, 9.144, 'ttn024801-e0w'],
])

register('Flat rotation stage', [ // XYZ
  ['RP01/M', 62.3, 62.3, 16.2, '1159-e0w'],
])

register('Translation axis horizontal, fixed pose', [ // XZY
  ['XF100/M', 153, 14.8, 55.5, 'ttn172367-e0w'],
])

register('Cage axis vertical, micrometer included', [ // XYZ
  ['SM1ZB/M', 55, 74.6, 50.7, 'sm1zb_m-e0w'],
])

register('Cage axis horizontal', [ // XZY
  ['CP33/M', 40.7, 8.9, 40.7, 'ttn189114-e0w'],
])

register('Rod axis horizontal, stud included', [ // YXZ
  ['ER4E', 107.6, 6, 6, '23114-e0w'],
])

register('Periscope, pillar vertical', [ // XZY
  ['RS99/M', 52.8, 150.2, 194.9, '6826-e0w'],
])

register('Pillar vertical, fixed pose', [ // XYZ
  ['RS99B/M', 75.5, 49.3, 58.1, '22345-e0w'],
  ['RS99T/M', 52.9, 78.2, 92.4, '12539-e0w'],
])

register('Vertical post, clamping hardware included', [ // XZY
  ['C1545/M', 112.5, 70.3, 112.5, 'ttn038323-e0w'],
])

register('Mounting face flat', [ // XZY
  ['CF125C/M', 36.4, 73.8, 15.8, 'cf125c_m-e0w'],
  ['CF175C/M', 36.6, 86.3, 16.2, 'ttn026566-e0w'],
  ['PB2/M', 60.6, 60.6, 12.7, '0266-e0w'],
])

register('Pedestal adapter, stud included', [ // XZY
  ['BE1/M', 31.8, 31.8, 12.4, '6790-e0w'],
])

register('Mounting face flat', [ // ZXY
  ['BA1L/M', 25, 115, 10, 'ttn011137-e0w'],
  ['BA2L/M', 50, 100, 10, 'ttn166881-e0w'],
  ['BA3/M', 50, 75, 10, '19228-e0w'],
  ['BA2S5/M', 50, 75, 6.25, '18442-e0w'],
  ['BA2S6/M', 50, 75, 12.5, '18443-e0w'],
  ['BA2S7/M', 50, 75, 25, '18444-e0w'],
])

register('Mounting face flat', [ // YXZ
  ['BA1SL/M', 25, 75, 10, 'ttn041844-e0w'],
])

register('Base with screws as supplied', [ // YXZ
  ['BA2T2/M', 50, 75, 15.1, '17097-e0w'],
])

register('Upright post or spacer', [ // XZY
  ['P250/M', 37.8, 37.8, 250, '0485-e0w'],
  ['RS100/M', 25, 25, 100, 'rs100_m-e0w'],
  ['RS12/M', 25, 25, 12.5, '2841-e0w'],
  ['RS25/M', 25, 25, 25, '2842-e0w'],
  ['RS300/M', 25, 25, 300, '18429-e0w'],
  ['RS38/M', 25, 25, 38, '12995-e0w'],
  ['RS3M', 25, 25, 3, '22302-e0w'],
  ['RS50/M', 25, 25, 50, '2843-e0w'],
  ['RS7/M', 25, 25, 7, 'ttn100802-e0w'],
  ['RS8/M', 25, 25, 8, 'ttn100804-e0w'],
])

register('Upright post, total height includes stud', [ // XZY
  ['TR20/M', 12.7, 12.7, 25, '6980-e0w'],
  ['TR75/M', 12.7, 12.7, 80, '0332-e0w'],
  ['TR100/M', 12.7, 12.7, 105, '0344-e0w'],
])

register('Horizontal beam, threaded barrel included', [ // YXZ
  ['AC254-050-A-ML', 30.5, 18.6, 30.5, '20589-e0w'],
  ['AC254-050-B-ML', 30.5, 15.7, 30.5, '15892-e0w'],
  ['AC254-075-B-ML', 30.5, 14.3, 30.5, '15894-e0w'],
  ['AC254-100-A-ML', 30.5, 14.3, 30.5, 'ac254-100-a-ml-e0w'],
  ['AC254-100-AB-ML', 30.5, 20.8, 30.5, 'ac254-100-ab-ml-e0w'],
  ['AC254-200-A-ML', 30.5, 15.7, 30.5, 'ac254-200-a-ml-e0w'],
  ['LA1131-AB-ML', 30.5, 12.3, 30.5, 'ttn320085-e0w'],
  ['LA1509-AB-ML', 30.5, 11.5, 30.5, 'ttn324938-e0w'],
  ['LA4579-AB-ML', 30.5, 11.5, 30.5, 'la4579-ab-ml-e0w'],
  ['WPH10M-405', 30.5, 12.7, 30.5, '21817-e0w'],
  ['WPMQ10M-532', 30.5, 12.7, 30.5, '19484-e0w'],
  ['WPMQ10M-808', 30.5, 12.7, 30.5, '21820-e0w'],
  ['WPQSM05-514', 17.8, 10.5, 17.8, 'ttn049281-e0w'],
  ['VRC2SM1', 30.5, 4.5, 30.5, 'ttn049137-e0w'],
])

register('Loose optic face up, holder excluded', [ // XYZ
  ['DMLP760R', 36, 25, 1, 'dmlp760r-e0w'],
  ['FGL780S', 50.8, 50.8, 2, '7297-e0w'],
  ['NDL-10C-4', 50, 10, 2.1, '12347-e0w'],
  ['NDL-25C-2', 100, 25, 2.1, '12348-e0w'],
  ['BB1-E02', 25.4, 25.4, 6, '3541-e0w'],
  ['BB1-E03', 25.4, 25.4, 6, '3544-e0w'],
  ['DMLP490', 25.4, 25.4, 3, 'dmlp490-e0w'],
  ['DMLP650', 25.4, 25.4, 3, 'dmlp650-e0w'],
  ['DMSP650', 25.4, 25.4, 3, 'dmsp650-e0w'],
  ['FELH0450', 25, 25, 3.5, 'ttn033504-e0w'],
  ['ND04B', 25, 25, 1, '2170-e0w'],
  ['PF05-03-P01', 12.7, 12.7, 6, '7710-e0w'],
  ['PF10-03-P01', 25.4, 25.4, 6, '7711-e0w'],
  ['UM10-45B', 25.4, 25.4, 9.5, 'ttn013982-e0w'],
  ['LA1229', 25.4, 25.4, 2.9, '3255-e0w'],
  ['LA1461', 25.4, 25.4, 2.7, '3257-e0w'],
  ['LA1461-A', 25.4, 25.4, 2.7, '4440-e0w'],
  ['LA1461-AB', 25.4, 25.4, 2.7, 'ttn195778-e0w'],
  ['LA1986-A', 25.4, 25.4, 3.3, '4436-e0w'],
])

register('Horizontal beam, cell included', [ // XZY
  ['GL5-A', 9.5, 12.7, 9.5, '4755-e0w'],
  ['NLC05', 25.4, 12, 25.4, 'ttn309074-e0w'],
  ['WPH05M-1030', 25.4, 5.9, 25.4, 'ttn006309-e0w'],
  ['WPH05M-514', 25.4, 5.9, 25.4, '0400-e0w'],
  ['WPH05M-532', 25.4, 5.9, 25.4, '0401-e0w'],
  ['WPH05M-808', 25.4, 5.9, 25.4, '12677-e0w'],
  ['WPQ05M-1030', 25.4, 5.9, 25.4, 'ttn006311-e0w'],
])

register('Thread axis horizontal', [ // XZY
  ['SM1A27', 30.5, 9.1, 30.5, '21771-e0w'],
  ['SM1A3', 26.3, 5.1, 26.3, '0165-e0w'],
  ['SM1AP1', 30.5, 5.4, 30.5, 'ttn335667-e0w'],
  ['SM1CP2', 30.5, 5.4, 30.5, '0757-e0w'],
])

register('Upright card, short edge horizontal', [ // XZY
  ['VRC2', 53.4, 1.1, 86.4, '19180-e0w'],
])

register('Frame or shelf as supplied, separate from table', [ // XZY
  ['TF1225A6', 2434, 1200, 600, 'etn012192-e0w'],
  ['TFS251', 2763.2, 600, 1840, 'etn012261-e0w'],
])

register('Full walkway frame as supplied', [ // ZXY
  ['TFL1225BW', 3853.6, 2453.6, 2230.1, 'tfl1225bw-e0w'],
])

register('Profiler head, horizontal beam with tall axis upright', [ // ZXY
  ['BP209-VIS/M', 79.5, 60.5, 104, '25066-e0w'],
])

// DL325.stp is Y-up. Its free cable plug extends beyond Z = -600 mm.
// Chassis alone spans X ±62 and Z -240 to +250 mm (drawing DL325.pdf).
// M-360-90.step is X-up with long leg vertical (drawing 360-90-ART-S.pdf).
// UBBR2.5 housing between Z=14.94 and 94.44 in DL-BKIT2U-S-M.step.
// This kit-based envelope describes the housing only, independent of grade.
const newport = new Map([
  ['DL325', {
    widthMm: 124, heightMm: 490, verticalMm: 44.45, dimensionSource: 'cad',
    dimensionNote: 'Stage only, excluding cables and controller · DL325 STEP',
  }],
  ['M-360-90', {
    widthMm: 70.7, heightMm: 71.2, verticalMm: 111.76, dimensionSource: 'cad',
    dimensionNote: 'Angle bracket, long leg vertical · M-360-90 STEP',
  }],
  ['UBBR2.5-5S', {
    widthMm: 82.8, heightMm: 79.5, verticalMm: 82.8, dimensionSource: 'cad',
    dimensionNote: 'Retroreflector housing estimate from DL-BKIT2U-S-M STEP, horizontal beam',
  }],
])

export function localCadGeometry(row) {
  const parts = row?.supplier === 'Thorlabs' ? thorlabs : row?.supplier === 'Newport' ? newport : null
  const match = parts?.get(row?.partNumber)
  return match ? { ...match } : null
}
