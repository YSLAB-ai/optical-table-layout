// Vendor title dimensions only. Never infer a physical size from the part
// number, the catalogue's default square, an aperture, travel, or focal length.
const number = String.raw`(?:\d+\/\d+|\d+(?:\.\d+)?)`
const unit = String.raw`(?:mm\b|m\b|["'])`
const length = `(${number})\\s*(${unit})`
const diameter = new RegExp(`Ø\\s*${length}`, 'gi')
const box = new RegExp(
  `(?:^|[ ,])(${number})\\s*(${unit})?\\s*x\\s*(${number})\\s*(${unit})?(?:\\s*x\\s*${length})?(?=[ ,)]|$)`, 'gi',
)

function mm(value, suffix) {
  const [numerator, denominator = 1] = value.split('/').map(Number)
  const scale = { mm: 1, m: 1000, '"': 25.4, "'": 304.8 }[suffix?.toLowerCase()]
  const result = numerator * scale / denominator
  return result >= 0.001 && result <= 10000 ? Number(result.toFixed(4)) : null
}

function footprint(widthMm, heightMm, dimensionNote, verticalMm) {
  if (!widthMm || !heightMm || verticalMm === null) return null
  return {
    widthMm, heightMm, ...(verticalMm ? { verticalMm } : {}),
    dimensionSource: 'title', dimensionNote,
  }
}

// Allow "600 x 900 x 25 mm" and mixed-unit tables such as 3' x 6' x 8.3".
// Reject titles containing competing dimension sets.
function rectangle(title) {
  const matches = [...title.matchAll(box)]
  if (matches.length !== 1) return null
  const [, x, xu, y, yu, z, zu] = matches[0]
  const common = !xu && !yu && zu === 'mm' ? 'mm' : undefined
  const width = mm(x, xu || common)
  const depth = mm(y, yu || common)
  const thickness = z ? mm(z, zu) : undefined
  return width && depth && thickness !== null ? [width, depth, thickness] : null
}

function singleDiameter(title) {
  const values = [...title.matchAll(diameter)].map(([, n, u]) => mm(n, u))
  // Axicons often repeat a diameter in metric and imperial units.
  if (values.length !== title.split('Ø').length - 1 || new Set(values).size !== 1) return null
  return values[0]
}

const postHeight = new RegExp(`\\b(?:L|Length|Thickness)\\s*=\\s*${length}|,\\s*${length}\\s+(?:Long|Thick)\\b`, 'i')
const postBody = /^(?:(?:Vacuum-Compatible|Graduated) )?(?:Optical(?: Construction)?|Aluminum|Mounting|(?:Fiberglass )?Pillar|Dynamically Damped) Post(?: with Hex Top)?,/i
const spacer = /^(?:(?:Mini-Series|Pillar) )?Post Spacer,/i

// Match the dimension attached to the outer hardware itself. A typical
// Ø1/2" wave plate in a Ø1" mount has a 25.4 mm external front face.
// Do not use the optic size or a nominal thread as housing dimensions.
const mountOD = new RegExp(`Wave Plate,\\s*Ø\\s*${length}\\s+Mount(?:,|$)`, 'i')
const ringOD = new RegExp(`(?:^|[ Ø])${length}\\s+(?:Outer Diameter|OD Adapter)\\b`, 'i')
const ringThickness = new RegExp(`,\\s*${length}\\s+Thick$`, 'i')

function hardwareFace(sku, title) {
  const isPlate = /^(?:WP[HQ]|WPM[HQ]|S?A[HQ]WP)\d/.test(sku)
  const isRing = /\b(?:locking ring|mounting adapter|OD adapter|outer diameter (?:adapter|round cage plate))\b/i.test(title)
  const size = isPlate ? title.match(mountOD) : isRing && title.match(ringOD)
  if (!size) return null
  const outer = mm(size[1], size[2])
  const thickness = title.match(ringThickness)
  if (thickness) return footprint(outer, outer, 'Adapter OD and thickness, lying flat', mm(thickness[1], thickness[2]))
  return footprint(outer, outer, isPlate ? 'Wave plate mount face only, external diameter' : 'Hardware face only, external diameter')
}

function mechanics(sku, title) {
  if (/^Ø/.test(title)) {
    const dia = singleDiameter(title)
    const description = title.replace(diameter, '').trim()
    if (!dia || (!postBody.test(description) && !spacer.test(description))) return null
    const size = title.match(postHeight)
    if (!size) return null
    return footprint(dia, dia, spacer.test(description) ? 'Post spacer' : 'Upright post body, excluding setscrews',
      mm(size[1] ?? size[3], size[2] ?? size[4]))
  }

  if (/\b(?:for|frame|enclosure|cart|supports?|kit|shelf|clamp|accessory|brackets?|ScienceDesk)\b/i.test(title)) return null
  if (/^BA2S\d/.test(sku) && /^Spacer,/i.test(title)) {
    const dims = rectangle(title)
    const thickness = title.match(postHeight)
    if (!dims || dims[2] || !thickness?.[3]) return null
    return footprint(dims[0], dims[1], 'Base spacer', mm(thickness[3], thickness[4]))
  }
  const isBoard = /\b(?:breadboard|optical table)\b/i.test(title)
  const isBase = /\b(?:mounting base|universal base plate|liquid-cooled baseplate)\b/i.test(title)
  if ((!isBoard && !isBase) || title.includes('Ø')) return null
  const dims = rectangle(title)
  if (!dims || !dims[2]) return null
  if (isBoard && /\blegs\b/i.test(title)) {
    return footprint(dims[0], dims[1], 'Tabletop thickness only, excluding isolator legs', dims[2])
  }
  return footprint(dims[0], dims[1], isBoard ? 'Nominal work surface and thickness' : 'Nominal base and thickness', dims[2])
}

// Face size is useful for a loose optic. Installing the optic vertically or
// adding a mount changes the footprint. Do not claim installed size or height.
const face = 'Nominal unmounted optic face only'
const lensFamily = /^(?:LA|LB|LC|LD|LE|LF|LBF|AC|ACN|ACT|ACL|AL|APL|ASL|LAT|LJ|LK|AYL|ACY|FRP|GRIN)\d/
const mirrorFamily = /^(?:BB|NB|PF|ME|UM|CM|CCM|DMLP|DMSP|FM|MPD|PFSQ)\d/
const plateFamily = /^(?:WG|WW|W|WGN|WL|WTSQ|UDP|VPW|VPWW|BSW|BSF|BSN|BSP|BSS|BST|BSX|BPD|PBSW|HBSY|AX|PS|DG|GE|GH|GP|GR|GT|GTD|GTI)\d/
const squareFace = new RegExp(`^${length}\\s+Square\\b`, 'i')
const cubeFront = new RegExp(`^${length}\\s+(?:Wire Grid )?(?:High-Power )?Polarizing Beamsplitter Cube\\b`, 'i')
const cubeBack = new RegExp(`Beamsplitter Cube,.*?,\\s*${length}$`, 'i')

function optic(sku, title) {
  if (/\b(?:mount|mounted|mounting|holder|housing|threaded|cage|assembly|system|adapter|cell|aperture|C\.?A|bore|waist|beam diameter|D-shaped|pair|set|kit|array|cap)\b/i.test(title)) return null
  if (/-ML\b/.test(sku)) return null
  if (/Ø[^,]*?\b(?:beam|pupil|hole)\b/i.test(title) && !/beam sampler/i.test(title)) return null
  if (/^(?:BS|PBS|WPBS)\d/.test(sku)) {
    const size = title.match(cubeFront) || title.match(cubeBack)
    if (!size) return null
    const side = mm(size[1], size[2])
    return footprint(side, side, 'Nominal unmounted beamsplitter cube', side)
  }

  // NE…B-A/B are coated variants of the NE…B bare ND filters. Restrict
  // other filter families to their nominal glass faces, with no cell size.
  const glass = /^FG(?:L|B|S|UV|V)/.test(sku) && /Colored Glass (?:Bandpass )?Filter/i.test(title)
  const nd = /^NE\d+B-[AB]$/.test(sku) && /Neutral Density Filter/i.test(title)
  const faceNote = glass ? 'Nominal filter glass face only, housing unverified' : face
  const recognized = glass || nd ||
    (lensFamily.test(sku) && /\b(?:lens|achromatic doublet|achromat)\b/i.test(title)) ||
    (mirrorFamily.test(sku) && /\bmirror\b/i.test(title)) ||
    (plateFamily.test(sku) && /\b(?:window|grating|beamsplitter|beam sampler|axicon|retroreflector|round wedge prism|diffuser)\b/i.test(title)) ||
    (/^R\d/.test(sku) && /\b(?:reticle|test target)\b/i.test(title)) ||
    (/\bunmounted\b/i.test(title) && /\b(?:filter|diffuser|polarizer|achromatic triplet)\b/i.test(title))
  if (!recognized) return null
  const square = title.match(squareFace)
  if (square) {
    const side = mm(square[1], square[2])
    return footprint(side, side, faceNote)
  }
  if (title.includes('Ø')) {
    const dia = singleDiameter(title)
    return footprint(dia, dia, faceNote)
  }
  if (/\ba?cylindrical lens\b/i.test(title)) {
    const l = title.match(/\bL\s*=\s*(\d+(?:\.\d+)?)\s*mm\b/i)
    const h = title.match(/\bH\s*=\s*(\d+(?:\.\d+)?)\s*mm\b/i)
    if (!l || !h) return null
    return footprint(mm(l[1], 'mm'), mm(h[1], 'mm'), face)
  }
  const dims = rectangle(title)
  return dims ? footprint(dims[0], dims[1], face) : null
}

export function thorlabsGeometry(row) {
  if (row?.supplier !== 'Thorlabs' || typeof row.partNumber !== 'string' || !row.partNumber || typeof row.name !== 'string') return null
  const title = row.name.replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&(?:#0*216|#x0*D8|oslash);|[⌀ø]/gi, 'Ø').replace(/&(?:quot|#34);|[″”]/gi, '"')
    .replace(/&(?:times|#215);|×/gi, 'x').replace(/&nbsp;|\s+/gi, ' ').trim()
  if (!title || /\b(?:pack|qty|pieces)\b/i.test(title)) return null
  if (row.category === 'Optics' || row.category === 'Optomechanics') {
    const housing = hardwareFace(row.partNumber, title)
    if (housing) return housing
  }
  if (row.category === 'Optomechanics' && !/^VPW\d/.test(row.partNumber)) return mechanics(row.partNumber, title)
  if (row.category === 'Motion Control' && /^(?:Discrete Piezo Stack|Co-Fired Piezo Actuator),/i.test(title)) {
    const dims = rectangle(title)
    if (!dims || !dims[2]) return null
    return footprint(dims[0], dims[1], 'Upright piezo body, excluding leads', dims[2])
  }
  if (row.category === 'Optics' || /^(?:GRIN|VPW)\d/.test(row.partNumber)) return optic(row.partNumber, title)
  return null
}
