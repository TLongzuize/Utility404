import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js/index-native.js'
import type { Processor, Report } from '../engine/types'
import { safeName, stem } from '../engine/validation'

export async function zipFiles(files: File[], report: Report) {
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

export const process: Processor = async (id, { files }, report) => {
  if (id !== 'package-outputs') throw new Error('Unknown archive operation.')
  return { files: [new File([await zipFiles(files, report)], 'utility404-results.zip', { type: 'application/zip' })] }
}
