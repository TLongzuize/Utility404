import type { JobResult, Processor } from '../engine/types'
import { number, fileSize, safeName, stem } from '../engine/validation'
import { fileHash, hex } from '../engine/crypto'
import { inferredType } from '../engine/file-types'
import { base64ToBytes, bytesToBase64 } from './foundation'

const archiveIds = new Set(['package-outputs', 'zip-create', 'zip-view', 'zip-extract'])
const securityIds = new Set([
  'password-generator',
  'passphrase-generator',
  'file-checksum',
  'file-integrity',
  'hmac-generator',
  'file-encrypt',
  'file-decrypt',
])

function table(facts: [string, string][]): JobResult {
  return { facts, text: facts.map(([key, value]) => `${key}: ${value}`).join('\n') }
}

async function compare([left, right]: File[], report: Parameters<Processor>[2]) {
  const block = 1024 ** 2
  const count = Math.min(left.size, right.size)
  for (let offset = 0; offset < count; offset += block) {
    const end = Math.min(count, offset + block)
    const [a, b] = await Promise.all([
      left.slice(offset, end).arrayBuffer(),
      right.slice(offset, end).arrayBuffer(),
    ])
    const bytes = new Uint8Array(a)
    const candidate = new Uint8Array(b)
    const index = bytes.findIndex((value, index) => value !== candidate[index])
    if (index >= 0)
      return table([
        ['Comparison', 'Different'],
        ['First different byte (zero-based)', String(offset + index)],
      ])
    report(end, count)
  }
  return left.size === right.size
    ? table([
        ['Comparison', 'Identical'],
        ['Bytes compared', String(count)],
      ])
    : table([
        ['Comparison', 'Different lengths'],
        ['Matching prefix (bytes)', String(count)],
        ['First file', fileSize(left.size)],
        ['Second file', fileSize(right.size)],
      ])
}

async function identify(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 64).arrayBuffer())
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value)
  const chars = new TextDecoder().decode(bytes)
  const match = [
    [starts(137, 80, 78, 71, 13, 10, 26, 10), 'PNG'],
    [starts(255, 216, 255), 'JPEG'],
    [chars.startsWith('GIF89a') || chars.startsWith('GIF87a'), 'GIF'],
    [chars.startsWith('%PDF-'), 'PDF'],
    [starts(80, 75, 3, 4) || starts(80, 75, 5, 6), 'ZIP container'],
    [chars.startsWith('RIFF') && chars.slice(8, 12) === 'WAVE', 'WAV'],
    [chars.startsWith('RIFF') && chars.slice(8, 12) === 'WEBP', 'WebP'],
    [starts(0x1a, 0x45, 0xdf, 0xa3), 'EBML container'],
    [chars.slice(4, 8) === 'ftyp', 'ISO Base Media container'],
    [chars.startsWith('U404AES1'), 'Utility404 AES envelope'],
  ].find((entry) => entry[0])
  return table([
    ['Detected header', String(match?.[1] ?? 'Unknown')],
    ['First bytes (hex)', hex(bytes).match(/../g)?.join(' ') ?? 'Empty file'],
  ])
}

export const process: Processor = async (id, { files, options }, report) => {
  if (archiveIds.has(id)) return (await import('./archives')).archiveOperation(id, { files, options }, report)
  if (securityIds.has(id)) return (await import('./file-security')).process(id, { files, options }, report)
  const file = files[0]
  switch (id) {
    case 'file-compare':
      return compare(files, report)
    case 'file-rename': {
      if (!options.base.trim()) throw new Error('Enter a base filename.')
      const start = number(options.start, 'a starting number', 0, Number.MAX_SAFE_INTEGER - files.length + 1)
      const digits = String(start + files.length - 1).length
      return {
        files: files.map(
          (input, index) =>
            new File(
              [input],
              safeName(
                `${options.base.trim()}-${String(start + index).padStart(digits, '0')}${input.name.slice(stem(input.name).length)}`,
              ),
              { type: input.type, lastModified: input.lastModified },
            ),
        ),
      }
    }
    case 'file-sizes': {
      const total = files.reduce((sum, entry) => sum + entry.size, 0)
      return {
        facts: [
          ['Files', String(files.length)],
          ['Total', fileSize(total)],
        ],
        text: files
          .toSorted((a, b) => b.size - a.size)
          .map((input) => `${input.size}\t${JSON.stringify(input.name)}`)
          .join('\n'),
      }
    }
    case 'file-duplicates': {
      const sizes = new Map<number, number>()
      for (const item of files) sizes.set(item.size, (sizes.get(item.size) ?? 0) + 1)
      const groups = new Map<string, string[]>()
      for (const [index, item] of files.entries()) {
        if ((sizes.get(item.size) ?? 0) > 1) {
          const key = `${item.size}:${await fileHash(item, 'SHA-256')}`
          groups.set(key, [...(groups.get(key) ?? []), `${index + 1}. ${item.name}`])
        }
        report(index + 1, files.length)
      }
      const duplicates = [...groups.values()].filter((group) => group.length > 1)
      return {
        facts: [['Duplicate groups', String(duplicates.length)]],
        text: duplicates.length
          ? duplicates.map((group) => group.join('\n')).join('\n\n')
          : 'No matching file digests.',
      }
    }
    case 'file-signature':
      return identify(file)
    case 'file-metadata':
      return table([
        ['Filename', file.name],
        ['Declared type', file.type || 'Unknown'],
        ['Size', `${file.size} bytes`],
        ['Modified', new Date(file.lastModified).toISOString()],
      ])
    case 'file-base64':
      return { text: bytesToBase64(new Uint8Array(await file.arrayBuffer())) }
    case 'base64-file': {
      const name = safeName(options.filename || 'decoded.bin')
      return { files: [new File([base64ToBytes(options.text ?? '')], name, { type: inferredType(name) })] }
    }
    case 'file-split': {
      const size = number(options.bytes, 'bytes per part', 1, Number.MAX_SAFE_INTEGER)
      const count = Math.ceil(file.size / size)
      const digits = Math.max(4, String(count).length)
      return {
        files: Array.from(
          { length: count },
          (_, index) =>
            new File(
              [file.slice(index * size, (index + 1) * size)],
              `${safeName(file.name)}.part${String(index + 1).padStart(digits, '0')}`,
            ),
        ),
      }
    }
    case 'file-join': {
      const name = safeName(options.filename || 'joined.bin')
      return { files: [new File(files, name, { type: inferredType(name) })] }
    }
    default:
      throw new Error('Unknown file utility.')
  }
}
