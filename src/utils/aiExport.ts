import { strToU8, zipSync } from 'fflate'
import license from '../../LICENSE?raw'
import guide from '../../ai/blender.md?raw'
import parts from '../../ai/cad-sourcing.md?raw'
import mounting from '../../ai/mounting.md?raw'
import optics from '../../ai/optical-validation.md?raw'
import bom from '../../ai/bom.md?raw'
import rendering from '../../ai/rendering.md?raw'
import preflight from '../../ai/preflight.py?raw'
import type { LayoutState } from '../types'

export const guideURL = import.meta.env.BASE_URL + 'ai/blender.md'

function promptFor(instructions: string) {
  return `Follow ${instructions} to build an editable Blender model from the attached LabTools layout. Preserve my layout and beam paths. Prefer stock parts, verify mounting holes and optical alignment, and include a bill of materials. Flag conflicts and ask before moving optics or substituting parts.`
}

// A remote agent cannot reach a guide on a developer's localhost.
export const onlinePrompt = promptFor(import.meta.env.VITE_BLENDER_GUIDE_URL || 'https://labtools.studio/ai/blender.md')

// Use the same public guides in the ZIP, even if the recipient cannot open links.
export function makeAiPackage(layout: LayoutState) {
  const prompt = promptFor('the enclosed blender.md and its local guides')
  const files = {
    'layout.json': JSON.stringify(layout, null, 2),
    'START-HERE.txt': `LabTools Studio · Blender handoff

Give this package to an AI agent that can run Blender. If ZIP uploads are
unsupported, extract the files and attach layout.json and the Markdown guides.
Review the JSON before sharing. It may include notes and unused custom parts.
Add any beam heights and constraints missing from the drawing.

Paste this prompt

${prompt}

Optional local check
Inspect preflight.py before running it with Python 3.8 or later.
Run python3 preflight.py layout.json > report.json in a fresh directory.
It checks schematic references and grid registration. It does not certify fit.

Project license
LICENSE.txt covers the bundled LabTools guides and checker. Your own layout
data remains yours.
`,
    'LICENSE.txt': license,
    'blender.md': guide,
    'cad-sourcing.md': parts,
    'mounting.md': mounting,
    'optical-validation.md': optics,
    'bom.md': bom,
    'rendering.md': rendering,
    'preflight.py': preflight,
  }
  const zip = zipSync(Object.fromEntries(
    Object.entries(files).map(([name, text]) => [name, strToU8(text)]),
  ))
  return new Blob([Uint8Array.from(zip)], { type: 'application/zip' })
}
