import { cp, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Keep the editable JSON in public/ for development. Pack only the build copy
// so ordinary static hosts can serve the catalog without special HTTP headers.
function packAssets(): Plugin {
  return {
    name: 'pack-optics-assets',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) return
      await cp('LICENSE', join(dir, 'LICENSE.txt'))
      await cp('ai', join(dir, 'ai'), { recursive: true })
      const base = join(dir, 'catalog', 'vendorCatalogIndex')
      const json = await readFile(base + '.json')
      await writeFile(base + '.bin', gzipSync(json))
      await unlink(base + '.json')
    },
  }
}

export default defineConfig({
  plugins: [react(), packAssets()],
  base: './',
  build: { license: { fileName: 'THIRD-PARTY-LICENSES.md' } },
})
