import { BlobReader, ZipReader } from '@zip.js/zip.js/index-native.js'
import { expect, test } from 'vitest'
import { zipFiles } from '../../src/tools/archives'

test('packages duplicate and unsafe names without dropping bytes', async () => {
  const zip = await zipFiles(
    [new File(['first'], '../source.txt'), new File(['second'], '../source.txt')],
    () => {},
  )
  const archive = new ZipReader(new BlobReader(zip))
  try {
    const entries = await archive.getEntries()
    expect(entries.map((entry) => entry.filename)).toEqual(['_source.txt', '_source-2.txt'])
    for (const [index, entry] of entries.entries()) {
      if (entry.directory) throw new Error('Unexpected directory')
      expect(new TextDecoder().decode(await entry.arrayBuffer())).toBe(index === 0 ? 'first' : 'second')
    }
  } finally {
    await archive.close()
  }
})
