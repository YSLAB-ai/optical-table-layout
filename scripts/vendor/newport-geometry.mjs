// Newport uses Width and Length in the table plane. A bare optic is described
// face up. Neither its face nor its clear aperture describes a mount.
const mmPerUnit = { mm: 1, cm: 10, m: 1000, in: 25.4, inch: 25.4, inches: 25.4, '"': 25.4, ft: 304.8 }

function clean(value) {
  return String(value ?? '').replace(/&nbsp;|&#160;|\u00a0/gi, ' ').replace(/\s+/g, ' ').trim()
}

// Require a positive, unit-bearing value. Ranges, alternative sizes and travel
// limits must never be collapsed into a single physical dimension.
function mm(value) {
  const match = clean(value).toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(mm|cm|m|in\.?|inch(?:es)?|"|ft\.?)$/)
  if (!match) return undefined
  const result = Number((Number(match[1]) * mmPerUnit[match[2].replace('.', '')]).toFixed(4))
  return result > 0 && result <= 10000 ? result : undefined
}

function sizes(value) {
  const fields = clean(value).split(/\s*[x×]\s*/i)
  if (fields.length !== 2 && fields.length !== 3) return []
  // Share units right-to-left, including "3 x 6 ft. x 8 in.".
  let unit = ''
  const result = []
  for (const field of fields.reverse()) {
    const explicit = field.match(/[a-z."]+$/i)?.[0]
    if (explicit) unit = explicit
    const valueMm = mm(explicit ? field : field + unit)
    if (!valueMm) return []
    result.unshift(valueMm)
  }
  return result
}

function box(widthMm, heightMm, verticalMm, dimensionNote, dimensionSource = 'spec') {
  if (!widthMm || !heightMm) return null
  return { widthMm, heightMm, ...(verticalMm ? { verticalMm } : {}), dimensionSource, dimensionNote }
}

function face(value) {
  const text = clean(value)
  if (/^ø/i.test(text)) {
    const diameter = mm(text.slice(1))
    return diameter ? [diameter, diameter] : []
  }
  const dims = sizes(text)
  return dims.length === 2 ? dims : []
}

function labelledBox(value) {
  const text = clean(value)
  // Specifications may use H × W × D or L × W × H. Don't guess an order
  // for an unlabeled electronics housing or a controller/head combination.
  const hwd = text.match(/^([\d.]+) H x ([\d.]+) W x ([\d.]+) D \(?mm\)?$/i)
  if (hwd) {
    const [, h, w, d] = hwd.map(field => mm(field + ' mm'))
    // ESP302-2N has inch-scale values labeled as mm. Skip undersized cases.
    return w >= 25 && d >= 25 && h ? [w, d, h] : []
  }
  const lwh = text.match(/^(.+?)\s*\(L\s*[x×]\s*W\s*[x×]\s*H\)$/i)
  if (lwh) {
    const [length, width, height] = sizes(lwh[1].match(/\[([^\]]+)\]$/)?.[1] ?? lwh[1])
    return height ? [width, length, height] : []
  }
  const inline = text.match(/^([\d.]+) \(?L\)? x ([\d.]+) \(?W\)? x\s*([\d.]+) \(?H\)? mm$/i)
  if (!inline) return []
  const [, l, w, h] = inline.map(field => mm(field + ' mm'))
  return h ? [w, l, h] : []
}

const flatBody = /\b(?:optical rails?|rail (?:flat )?carrier|riser carrier|optical post carrier|base ?plate|mounting (?:platform|plate)|spacer plate|modular riser plates|top plate|shelf|isolation platform|light tight enclosure|optical table enclosure|air compressor|micro ?lens array)$/i
const tableTop = /\b(?:optical table(?: system)?|optical breadboard(?: plate)?|optical workstation|active isolation workstation|vision isostation)$/i
const looseOptic = /\b(?:mirrors?|supermirror|wave ?plate|lens(?:es)?|microlens|window|filter|beam ?splitter(?: cube)?|beam sampler|beam combiner|disk diffuser|linear polarizers?|thin film polarizer|pinhole|beam aperture disk)$/i
const notLoose = /\b(?:kit|pack|set|bundle|mount(?:ed)?|holder|stage|adapter|adaptor|objective|assembly|barrel|wheel|motorized|parabolic|d-shaped|pellicle|fiber|safety|with housing)\b/i

export function newportGeometry(row) {
  if (!row || (row.supplier && row.supplier !== 'Newport')) return null
  // The feed also includes family-page placeholders with sample SKU specs.
  if (/\/f\//.test(row.url || row.detailUrl || '')) return null
  const specs = row.specs ?? {}
  // Newport family pages sometimes file a mirror mount under "Mirrors".
  // The row summary and the labeled fields refer to the specific SKU.
  const title = clean(row.notes || row.familyPageDescription || row.name)
  const family = title.split(',')[0].trim()
  const thick = mm(specs.Thickness)
  const height = mm(specs.Height)
  if (tableTop.test(family) || flatBody.test(family)) {
    const width = mm(specs.Width)
    const length = mm(specs.Length)
    if (width && length) {
      if (tableTop.test(family)) {
        // Nominal "5 ft" tops can have 59.06 in. net width. Reject larger
        // conflicts (e.g. a 4 × 6 ft title and a 3 × 6 ft specification).
        const pair = title.split(',').map(sizes).find(dims => dims.length >= 2)
        if (pair && (Math.abs(pair[0] - width) > width * 0.02 ||
                     Math.abs(pair[1] - length) > length * 0.02)) return null
        return box(width, length, thick, 'Tabletop only, excluding supports')
      }
      if (/micro ?lens array/i.test(family)) return box(width, length, thick, 'Unmounted array face')
      return box(width, length, height ?? thick, 'Nominal body width and length')
    }
  }

  if (/\b(?:base|adapt[oe]r plate|top plate|bottom plate|isolator|isolation mount|mounting foot)$/i.test(family)) {
    const base = clean(specs['Base size'] || specs.Dimensions)
    const [w, d, h] = /^ø/i.test(base) ? face(base) : sizes(base)
    if (w && d) return box(w, d, h ?? height ?? mm(specs['Isolator Height']) ?? thick, 'Nominal base or plate size')
  }

  if (/^(?:optical (?:mounting )?post|support rod)$/i.test(family) &&
      !/\b(?:base|clamp|holder|pack|set|kit)\b/i.test(title + ' ' + clean(specs.Type))) {
    const diameter = mm(specs.Diameter)
    return height && diameter ? box(diameter, diameter, height, 'Upright post body, excluding fasteners') : null
  }

  if (/\bHeNe laser$/i.test(family)) {
    const tube = clean(specs.Size).match(/^(\d+(?:\.\d+)?)\s*[x×]\s*ø\s*([\d.]+)\s*mm$/i)
    if (tube) {
      const diameter = mm(tube[2] + ' mm')
      return box(mm(tube[1] + ' mm'), diameter, diameter, 'Horizontal laser tube, excluding supports and power supply')
    }
  }

  const [w, d, h] = labelledBox(specs.Dimensions)
  if (w && d && h) return box(w, d, h, 'Labeled enclosure dimensions')

  if (!looseOptic.test(family) || notLoose.test(title)) return null
  if (specs.Shape === 'Cube' || /\bcube\b/i.test(family)) {
    const [a, b, c] = sizes(specs.Size)
    return a && a === b && b === c ? box(a, b, c, 'Unmounted beamsplitter cube') : null
  }

  const faceNote = 'Unmounted optic face, excluding holder'
  const shape = clean(specs['Mirror Shape'])
  const [x, y] = face(specs['Mirror Size'] || specs['Optic Size'] || specs.Size)
  const diameter = mm(specs.Diameter)
  if (x && y) {
    if (diameter && (diameter !== x || diameter !== y)) return null
    return box(x, y, thick, faceNote)
  }

  if (shape === 'Elliptical' || shape === 'Square') {
    const pair = title.split(',').map(sizes).find(fields => fields.length === 2)
    return pair ? box(pair[0], pair[1], thick, faceNote, 'title') : null
  }
  if (diameter) return box(diameter, diameter, thick, faceNote)

  // A small run of meniscus lenses omits the unit in the Diameter field.
  // Require the same number in a standalone, metric title field (never EFL).
  if (/meniscus lens$/i.test(family)) {
    const value = title.split(',').map(mm).find(size => size && size === Number(specs.Diameter))
    if (value) return box(value, value, thick, faceNote, 'title')
  }
  return null
}
