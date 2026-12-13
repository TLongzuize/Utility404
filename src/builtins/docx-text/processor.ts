import { BlobReader, ZipReader } from '@zip.js/zip.js/index-native.js'
import { SaxesParser } from 'saxes'
import { archivePath } from '../../tools/archives'
import { checkMemory } from '../../engine/memory'
import type { Processor } from '../../engine/types'
const namespaces = new Set([
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main',
])
export const process: Processor = async (_, { files }) => {
  const zip = new ZipReader(new BlobReader(files[0]), { useWebWorkers: false })
  try {
    const entries = await zip.getEntries()
    const parts = entries.filter((e) => e.filename === 'word/document.xml')
    for (const entry of entries) archivePath(entry.filename)
    const part = parts[0]
    if (
      parts.length !== 1 ||
      part.directory ||
      part.encrypted ||
      !entries.some((e) => e.filename === '[Content_Types].xml')
    )
      throw Error('Choose an unencrypted DOCX document.')
    const size = part.uncompressedSize
    if (!Number.isSafeInteger(size) || size <= 0) throw Error('Invalid document size.')
    checkMemory(size * 12)
    let used = 0,
      inside = false,
      root = false
    const decoder = new TextDecoder('utf-8', { fatal: true })
    const parser = new SaxesParser({ xmlns: true })
    const out: string[] = []
    parser.on('doctype', () => {
      throw Error('DTD is unsupported.')
    })
    parser.on('opentag', (tag) => {
      if (!namespaces.has(tag.uri)) return
      if (tag.local === 'document') root = true
      if (tag.local === 't') inside = true
      if (tag.local === 'tab') out.push('\t')
      if (['br', 'cr'].includes(tag.local)) out.push('\n')
    })
    parser.on('text', (s) => {
      if (inside) out.push(s)
    })
    parser.on('cdata', (s) => {
      if (inside) out.push(s)
    })
    parser.on('closetag', (tag) => {
      if (!namespaces.has(tag.uri)) return
      if (tag.local === 't') inside = false
      if (tag.local === 'p') out.push('\n')
    })
    await part.getData(
      new WritableStream<Uint8Array>({
        write(chunk) {
          used += chunk.byteLength
          if (used > size) throw Error('Invalid document size.')
          parser.write(decoder.decode(chunk, { stream: true }))
        },
      }),
      { checkSignature: true, useWebWorkers: false },
    )
    parser.write(decoder.decode()).close()
    const text = out.join('').trimEnd()
    if (!root || used !== size || !text) throw Error('No readable DOCX text.')
    return { text }
  } finally {
    await zip.close()
  }
}
