import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { basename } from 'node:path'

const target = new URL('../public/pdf-assets/', import.meta.url)
rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
for (const directory of ['standard_fonts', 'cmaps', 'iccs', 'wasm']) {
  cpSync(new URL(`../node_modules/pdfjs-dist/${directory}`, import.meta.url), new URL(directory, target), {
    recursive: true,
    filter: (source) => !/liberation|quickjs/i.test(basename(source)),
  })
}
// Use the unmodified OFL 2.1.5 release of Liberation Sans as PDF.js's Helvetica fallback.
cpSync(new URL('../vendor/liberation-sans/', import.meta.url), new URL('standard_fonts/', target), {
  recursive: true,
})
cpSync(new URL('../node_modules/pdfjs-dist/LICENSE', import.meta.url), new URL('LICENSE-PDF.js', target))

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import ocr from '../src/ocr/assets.json' with { type: 'json' }
mkdirSync(new URL('../public/ocr/', import.meta.url), { recursive: true })
for (const [name, entry] of Object.entries(ocr)) {
  const source = new URL('../node_modules/' + entry.path, import.meta.url)
  if (createHash('sha256').update(readFileSync(source)).digest('hex') !== entry.sha256)
    throw Error('Unexpected OCR resource ' + name)
  cpSync(source, new URL('../public/ocr/' + name, import.meta.url))
}
