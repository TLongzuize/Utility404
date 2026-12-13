import { BlobReader, BlobWriter, ZipReader, ZipWriter, type FileEntry } from '@zip.js/zip.js/index-native.js'
import type { Processor, Report } from '../engine/types'
import { inferredType } from '../engine/file-types'
import { fileSize, safeName, stem } from '../engine/validation'
import { checkMemory } from '../engine/memory'

export async function zipFiles(files: File[], report: Report) {
  checkMemory(files.reduce((sum, file) => sum + file.size + 256, 0))
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  const names = new Set<string>()
  for (const [index, file] of files.entries()) {
    const base = safeName(file.name)
    const suffix = base.slice(stem(base).length)
    let name = base
    let sequence = 2
    while (names.has(name.toLowerCase())) name = `${stem(base)}-${sequence++}${suffix}`
    names.add(name.toLowerCase())
    await writer.add(name, new BlobReader(file), { level: 0, useWebWorkers: false })
    report(index + 1, files.length)
  }
  return writer.close()
}

export function archivePath(path: string) {
  // eslint-disable-next-line no-control-regex -- reject control characters in untrusted entry names
  if (/[\\\u0000-\u001f\u007f]/.test(path) || path.startsWith('/') || /(^|\/)[a-z]:/i.test(path))
    throw new Error('The archive contains an unsafe entry name.')
  const items = path.replace(/\/$/, '').split('/')
  if (
    items.some((segment) => !segment.trim() || segment === '.' || segment === '..' || segment.trim() === '..')
  )
    throw new Error('The archive contains an unsafe entry path.')
  return safeName(items[items.length - 1].normalize('NFC'))
}

function verifyEntry(entry: FileEntry, archiveSize: number, allowed: boolean) {
  const kind = (entry.unixMode ?? 0) & 0xf000
  if (kind !== 0 && kind !== 0x8000)
    throw new Error('This archive contains a symbolic link or another unsupported entry type.')
  if (entry.encrypted) throw new Error('Encrypted ZIP entries are unsupported.')
  if (
    !Number.isSafeInteger(entry.uncompressedSize) ||
    entry.uncompressedSize < 0 ||
    !Number.isSafeInteger(entry.compressedSize) ||
    entry.compressedSize < 0 ||
    entry.compressedSize > archiveSize
  )
    throw new Error('Invalid ZIP entry size.')
  if (
    !allowed &&
    entry.uncompressedSize > 32 * 1024 ** 2 &&
    entry.uncompressedSize > Math.max(1, entry.compressedSize) * 256
  ) {
    throw new Error(
      'This ZIP entry declares an unusually large expansion. Review the contents before allowing extraction.',
    )
  }
}

async function extractEntry(entry: FileEntry, filename: string) {
  const parts: Uint8Array<ArrayBuffer>[] = []
  let total = 0
  await entry.getData(
    new WritableStream<Uint8Array>({
      write(chunk) {
        total += chunk.byteLength
        if (total > entry.uncompressedSize) throw new Error('An entry exceeded its declared size.')
        parts.push(new Uint8Array(chunk))
      },
    }),
    { checkSignature: true, useWebWorkers: false },
  )
  if (total !== entry.uncompressedSize) throw new Error('An entry did not match its declared size.')
  return new File(parts, filename, { type: inferredType(filename) })
}

async function isFinderMetadata(name: string, file: File) {
  const leaf = name.split('/').at(-1)
  if (!leaf?.startsWith('._') && leaf !== '.DS_Store') return false
  if (file.size < 8) return false
  const header = new DataView(await file.slice(0, 8).arrayBuffer())
  return leaf === '.DS_Store'
    ? header.getUint32(0) === 1 && header.getUint32(4) === 0x42756431
    : file.size >= 26 &&
        header.getUint32(0) === 0x00051607 &&
        [0x10000, 0x20000].includes(header.getUint32(4))
}

export const archiveOperation: Processor = async (id, { files, options }, report) => {
  if (id === 'package-outputs' || id === 'zip-create') {
    const name = id === 'zip-create' ? 'archive.zip' : 'utility404-results.zip'
    return { files: [new File([await zipFiles(files, report)], name, { type: 'application/zip' })] }
  }
  if (id !== 'zip-view' && id !== 'zip-extract') throw new Error('Unknown archive operation.')
  const archive = new ZipReader(new BlobReader(files[0]), { useWebWorkers: false })
  try {
    const entries = await archive.getEntries()
    const regular = entries.filter((entry) => !entry.directory)
    const total = regular.reduce((bytes, entry) => bytes + entry.uncompressedSize, 0)
    if (id === 'zip-view') {
      return {
        facts: [
          ['Files', String(regular.length)],
          ['Declared size', fileSize(total)],
          ['Archive size', fileSize(files[0].size)],
        ],
        text: entries
          .map(
            (entry) =>
              `${JSON.stringify(entry.filename)}\t${entry.directory ? 'directory' : fileSize(entry.uncompressedSize)}${entry.encrypted ? '\tencrypted' : ''}`,
          )
          .join('\n'),
      }
    }
    const allowed = options.allowExpansion === 'true'
    if (!Number.isSafeInteger(total)) throw new Error('The archive declares an unsupported total size.')
    if (!allowed && total > 32 * 1024 ** 2 && total > files[0].size * 256)
      throw new Error(
        'This ZIP declares an unusually large expansion. Review its contents before allowing extraction.',
      )
    for (const entry of entries) archivePath(entry.filename)
    for (const entry of regular) verifyEntry(entry, files[0].size, allowed)
    if (!regular.length) return { text: 'This archive contains no files.' }
    checkMemory(total + regular.reduce((largest, item) => Math.max(largest, item.uncompressedSize), 0))
    const output: File[] = []
    const changes: string[] = []
    const names = new Set<string>()
    for (const [index, entry] of regular.entries()) {
      const base = archivePath(entry.filename)
      let name = base
      let suffix = 2
      while (names.has(name.toLowerCase())) name = `${stem(base)}-${suffix++}${base.slice(stem(base).length)}`
      const file = await extractEntry(entry, name)
      if (options.skipMac === 'true' && (await isFinderMetadata(entry.filename, file))) {
        changes.push(JSON.stringify(entry.filename) + ' → ∅')
      } else {
        names.add(name.toLowerCase())
        output.push(file)
        if (entry.filename !== name)
          changes.push(JSON.stringify(entry.filename) + ' → ' + JSON.stringify(name))
      }
      report(index + 1, regular.length)
    }
    return { files: output, text: changes.length ? changes.join('\n') : undefined }
  } finally {
    await archive.close()
  }
}
