import { readFile } from 'node:fs/promises'
import { PDFDocument, PDFName, PDFDict, PDFString, degrees } from 'pdf-lib'
import { BlobReader, BlobWriter, ZipWriter } from '@zip.js/zip.js/index-native.js'
import { expect, test } from 'vitest'
import { process as pdf } from '../../src/tools/pdf'
import { process as developer } from '../../src/tools/developer'
import { archiveOperation, archivePath } from '../../src/tools/archives'
import { memoryBudget, estimateJobMemory } from '../../src/engine/memory'

const noop = () => {}
const file = async (name: string) =>
  new File([new Uint8Array(await readFile('tests/fixtures/' + name))], name)
const asPdf = async (doc: PDFDocument) => new File([new Uint8Array(await doc.save())], 'test.pdf')

test('EVO-007 unknown device permits two 15 MiB PDFs, still rejects excessive input', () => {
  const estimate = (size: number) =>
    estimateJobMemory(
      { id: 'merge-pdf', engine: 'pdf' },
      { options: {}, files: [{ size }, { size }] as File[] },
    )
  expect(estimate(15 * 1024 ** 2)).toBeLessThan(memoryBudget(0))
  expect(estimate(100 * 1024 ** 2)).toBeGreaterThan(memoryBudget(0))
})

test.each(['merge-pdf', 'split-pdf', 'extract-pdf-pages', 'remove-pdf-pages', 'reorder-pdf-pages'])(
  'EVO-014 %s keeps URI, geometry and text streams after explicit consent',
  async (id) => {
    const tagged = await file('chromium-tagged.pdf')
    const doc = await PDFDocument.create()
    doc.addPage([230, 510]).setRotation(degrees(90))
    const files = id === 'merge-pdf' ? [tagged, await asPdf(doc)] : [tagged]
    const pages = id === 'remove-pdf-pages' ? '2' : id === 'reorder-pdf-pages' ? '2,1' : '1'
    await expect(pdf(id, { files, options: { pages } }, noop)).rejects.toThrow(/structured content/)
    const out = await pdf(id, { files, options: { pages, portableCopy: 'true' } }, noop)
    const result = await PDFDocument.load(await out.files![0].arrayBuffer())
    expect(result.getPageCount()).toBe(id === 'merge-pdf' ? 3 : id === 'reorder-pdf-pages' ? 2 : 1)
    const page = result.getPage(id === 'reorder-pdf-pages' ? 1 : 0)
    expect(page.getSize()).toEqual({ width: 612, height: 792 })
    expect(page.node.Contents()).toBeTruthy()
    const link = page.node.Annots()!.lookup(0, PDFDict)
    expect(link.lookup(PDFName.of('A'), PDFDict).lookup(PDFName.of('URI'), PDFString).decodeText()).toBe(
      'https://example.org/',
    )
    expect(link.has(PDFName.of('StructParent'))).toBe(false)
    if (id === 'merge-pdf') {
      expect(result.getPage(2).getRotation().angle).toBe(90)
      expect(result.getPage(2).getSize()).toEqual({ width: 230, height: 510 })
    }
  },
)
test('EVO-014 opt-in never accepts interactive forms or script annotations', async () => {
  const doc = await PDFDocument.create()
  const page = doc.addPage()
  const reject = async () =>
    expect(
      pdf('split-pdf', { files: [await asPdf(doc)], options: { portableCopy: 'true' } }, noop),
    ).rejects.toThrow()
  page.node.set(PDFName.of('Annots'), doc.context.obj([{ Subtype: 'Link', A: { S: 'JavaScript' } }]))
  await reject()
  page.node.delete(PDFName.of('Annots'))
  doc.getForm().createTextField('x').addToPage(page)
  await reject()
})

const csv = async (text: string, delimiter = 'auto') =>
  (await developer('csv-to-json', { files: [], options: { text, delimiter } }, noop)).text!
test('EVO-017 quoted multiline CSV, BOM, explicit delimiter and ambiguity', async () => {
  expect(JSON.parse(await csv('\uFEFFten;tuoi\r\n"Đức; ""D""\nX";17'))).toEqual([
    { ten: 'Đức; "D"\nX', tuoi: '17' },
  ])
  expect(JSON.parse(await csv('a\tb\n1\t2'))).toEqual([{ a: '1', b: '2' }])
  await expect(csv('a,b;c\n1,2;3')).rejects.toThrow(/delimiter/)
  expect(JSON.parse(await csv('a,b;c\n1,2;3', 'semicolon'))).toEqual([{ 'a,b': '1,2', c: '3' }])
  await expect(csv('a;b\n1')).rejects.toThrow()
  await expect(csv('a;b\n"bad;2')).rejects.toThrow()
})
async function extract(entries: [string, string][], skipMac = '') {
  const writer = new ZipWriter(new BlobWriter())
  for (const [name, value] of entries)
    await writer.add(name, new BlobReader(new Blob([value])), { useWebWorkers: false, level: 0 })
  return archiveOperation(
    'zip-extract',
    { files: [new File([await writer.close()], 'sample.zip')], options: { skipMac } },
    noop,
  )
}
test('EVO-018 explicit metadata filtering preserves ordinary dotfiles and unrelated entries', async () => {
  const entries: [string, string][] = [
    ['__MACOSX/._a', '\0\x05\x16\x07\0\x02\0\0'.padEnd(26, '\0')],
    ['.DS_Store', '\0\0\0\x01Bud1'],
    ['._notes', 'private'],
    ['__MACOSX/keep', 'a'],
  ]
  expect((await extract(entries)).files).toHaveLength(4)
  expect((await extract(entries, 'true')).files?.map((x) => x.name)).toEqual(['_notes', 'keep'])
})
test('EVO-019 safely normalizes ZIP collisions, reserved names and paths', async () => {
  const r = await extract([
    ['x/log 10:30.txt', 'a'],
    ['log 10_30.txt', 'b'],
    ['con.txt', 'c'],
  ])
  expect(r.files?.map((x) => x.name)).toEqual(['log 10_30.txt', 'log 10_30-2.txt', '_con.txt'])
  expect(await Promise.all(r.files!.map((x) => x.text()))).toEqual(['a', 'b', 'c'])
  expect(r.text).toContain('10:30')
  for (const path of ['C:foo', 'C:/evil', 'dir/../bad', '//share', 'x\\y'])
    expect(() => archivePath(path)).toThrow()
})
