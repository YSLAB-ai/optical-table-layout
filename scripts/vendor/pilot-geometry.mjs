// Top view in mm. Keep the catalogue sizes nominal and separate from drilling
// coordinates. Neither a symmetric footprint nor its centre implies a bolt axis.
const bases = new Map([
  ['BA1/M', [25, 75, 10]],
  ['BA1S/M', [25, 58, 10]],
  ['BA2/M', [50, 75, 10]],
])

// Thorlabs STEP models at media.thorlabs.com/globalassets/items/ (file IDs
// below). Union all solids in the supplied pose, including thumbscrews and
// adjusters. Round out to 0.1 mm. These estimates exclude adjustment travel.
// PH models: +Y upright, X × Z plan. The 12.7 mm in their title is the post.
const holderDepths = new Map([
  ['PH40/M', 32.9], // p/ph/ph4/ph40_m/23131-e0w.step, Z span 32.874
  ['PH50/M', 35.1], // p/ph/ph5/ph50_m/23132-e0w.step, Z span 35.0171
  ['PH75/M', 35.1], // p/ph/ph7/ph75_m/23133-e0w.step, Z span 35.0171
])

export function getPilotGeometry(sku, name) {
  const title = typeof name === 'string' ? name.trim() : ''
  if (bases.has(sku)) {
    const match = title.match(/^Mounting Base,\s*([\d.]+)\s*mm\s*[x×]\s*([\d.]+)\s*mm\s*[x×]\s*([\d.]+)\s*mm$/i)
    if (match && bases.get(sku).every((size, i) => size === Number(match[i + 1]))) {
      const [widthMm, heightMm, verticalMm] = match.slice(1).map(Number)
      return { widthMm, heightMm, verticalMm, basis: 'title', detail: 'Nominal base size from product title' }
    }
  }

  const post = /^(TR(?:30|40|50)|PH(?:40|50|75))\/M$/.exec(sku)
  const length = title.match(/\bL\s*=\s*([\d.]+)\s*mm$/i)
  if (post && length && Number(length[1]) === Number(post[1].slice(2))) {
    const verticalMm = Number(length[1])
    const body = sku.startsWith('TR') && title.match(/^Ø\s*([\d.]+)\s*mm Optical Post,/i)
    if (body && Number(body[1]) === 12.7) {
      const diameter = Number(body[1])
      return {
        widthMm: diameter, heightMm: diameter, verticalMm,
        basis: 'title', detail: 'Upright post body, excluding the setscrew',
      }
    }
    if (holderDepths.has(sku) && /^Ø\s*12\.7\s*mm Post Holder,/i.test(title)) {
      return {
        widthMm: 25, heightMm: holderDepths.get(sku), verticalMm,
        basis: 'cad', detail: 'Estimated STEP envelope with thumbscrew',
      }
    }
  }

  if (sku === 'KM100CP/M' && /^Kinematic Mirror Mount\b/i.test(title)) {
    // k/km/km1/km100cp_m/24180-e0w.step, -Z upright. X × Y × Z spans
    // 58.1536 × 41.1020 × 58.1556. The optic size is not the mount size.
    return {
      widthMm: 58.2, heightMm: 41.2, verticalMm: 58.2,
      basis: 'cad', detail: 'Estimated upright STEP envelope with adjusters',
    }
  }
  return { basis: 'partial', detail: 'Footprint unverified' }
}
