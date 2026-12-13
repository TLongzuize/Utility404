import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js/index-native.js'
import { expect, test } from 'vitest'
import { decryptFile, encryptFile, fileHash } from '../../src/engine/crypto'
import { archivePath } from '../../src/tools/archives'
import { process } from '../../src/tools/files'

const run = (id: string, files: File[], options: Record<string, string> = {}) =>
  process(id, { files, options }, () => {})
const source = new File(['abcABC000'], 'original.txt', { type: 'text/plain' })

test('checksums, comparisons, matching groups and byte splits are exact', async () => {
  expect(await fileHash(new File(['abc'], 'abc.txt'), 'SHA-256')).toBe(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  )
  const integrity = await run('file-integrity', [source], {
    expected: await fileHash(source, 'SHA-512'),
    algorithm: 'SHA-512',
  })
  expect(integrity.facts).toContainEqual(['Integrity', 'Match'])
  expect((await run('file-compare', [source, new File(['abcD'], 'different.txt')])).facts).toContainEqual([
    'First different byte (zero-based)',
    '3',
  ])
  expect(
    (await run('file-duplicates', [source, source, new File(['123456789'], 'different.txt')])).facts,
  ).toContainEqual(['Duplicate groups', '1'])
  const split = await run('file-split', [source], { bytes: '4' })
  expect(split.files?.map((item) => item.size)).toEqual([4, 4, 1])
  const restored = await run('file-join', split.files!, { filename: 'restored.txt' })
  expect(await restored.files![0].text()).toBe(await source.text())
  const b64 = (await run('file-base64', [source])).text!
  expect(await (await run('base64-file', [], { text: b64, filename: 'out.txt' })).files![0].text()).toBe(
    await source.text(),
  )
  expect((await run('file-rename', [source], { base: 'renamed', start: '1' })).files![0].name).toBe(
    'renamed-1.txt',
  )
  expect((await run('file-signature', [new File(['%PDF-1.4'], 'unknown.bin')])).text).toContain('PDF')
})

test('ZIP extracts stored and deflated byte contents, including empty files', async () => {
  const writer = new ZipWriter(new BlobWriter('application/zip'))
  await writer.add('folder/entry.txt', new BlobReader(source), { level: 6, useWebWorkers: false })
  await writer.add('empty.txt', new BlobReader(new Blob([])), { level: 0, useWebWorkers: false })
  const zip = new File([await writer.close()], 'input.zip')
  const contents = await run('zip-view', [zip])
  expect(contents.text).toContain('folder/entry.txt')
  const extracted = await run('zip-extract', [zip])
  expect(extracted.files?.map((entry) => entry.name)).toEqual(['entry.txt', 'empty.txt'])
  expect(await extracted.files![0].text()).toBe('abcABC000')
  expect(extracted.files![1].size).toBe(0)
  await expect(run('zip-extract', [new File(['bad ZIP'], 'bad.zip')])).rejects.toThrow()
})

test.each([
  '../outside.txt',
  '/absolute.txt',
  'nested/../up.txt',
  'C:\\unix.txt',
  'safe\\unsafe.txt',
  'nested//empty.txt',
])('unsafe archive path %s is rejected', (input) => {
  expect(() => archivePath(input)).toThrow('unsafe')
})

test('AES-GCM roundtrip authenticates content and rejects wrong keys and damaged bytes', async () => {
  const secret = 'synthetic verification phrase'
  const a = new File([await encryptFile(source, secret)], 'test.u404')
  const b = new File([await encryptFile(source, secret)], 'other.u404')
  expect(new Uint8Array(await a.arrayBuffer())).not.toEqual(new Uint8Array(await b.arrayBuffer()))
  const restored = await decryptFile(a, secret)
  expect(new TextDecoder().decode(restored)).toBe(await source.text())
  await expect(decryptFile(a, 'a different phrase')).rejects.toThrow('authenticate')
  const damaged = new Uint8Array(await a.arrayBuffer())
  damaged[damaged.length - 1] ^= 1
  await expect(decryptFile(new File([damaged], 'damaged.u404'), secret)).rejects.toThrow('authenticate')
})

test('HMAC uses the standard algorithm and random generators honor their settings', async () => {
  expect(
    (
      await run('hmac-generator', [], {
        key: 'key',
        text: 'The quick brown fox jumps over the lazy dog',
        algorithm: 'SHA-256',
      })
    ).text,
  ).toBe('f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8')
  const pass = await run('password-generator', [], { length: '48', digits: 'true' })
  expect(pass.text).toMatch(/^\d{48}$/)
  const passphrase = await run('passphrase-generator', [], { count: '8', separator: '-' })
  expect(passphrase.text?.split('-')).toHaveLength(8)
})
