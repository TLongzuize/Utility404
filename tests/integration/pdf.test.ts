import { PDFDocument, PDFName, PDFString } from 'pdf-lib'
import { expect, test } from 'vitest'
import { pdfPages } from '../../src/engine/pdf-pages'
import { process } from '../../src/tools/pdf'

async function fixture(interactive = false) {
  const doc = await PDFDocument.create()
  doc.addPage([160, 200])
  doc.addPage([260, 200])
  doc.setTitle('Original title')
  if (interactive) doc.getForm().createTextField('name').addToPage(doc.getPage(0))
  return new File([new Uint8Array(await doc.save())], 'original.pdf', { type: 'application/pdf' })
}

const invoke = (id: string, files: File[], options: Record<string, string> = {}) =>
  process(id, { files, options }, () => {})
const extract = async (file: File) => PDFDocument.load(await file.arrayBuffer())

test('page lists validate ranges and preserve requested order', () => {
  expect(pdfPages('4, 1-2', 4, true)).toEqual([3, 0, 1])
  expect(() => pdfPages('1-2, 2', 4)).toThrow('more than once')
  expect(() => pdfPages('2-1', 4)).toThrow('ascending')
  expect(() => pdfPages('1-999999999', 4)).toThrow()
  expect(() => pdfPages('', 4, true)).toThrow()
})

test('PDF merge, split, extract, reorder, remove and rotate affect the requested pages', async () => {
  const original = await fixture()
  const merged = await invoke('merge-pdf', [original, original])
  expect((await extract(merged.files![0])).getPages().map((page) => page.getWidth())).toEqual([
    160, 260, 160, 260,
  ])
  const split = await invoke('split-pdf', [original])
  expect(split.files?.map((file) => file.name)).toEqual(['original-page-1.pdf', 'original-page-2.pdf'])
  expect(
    await Promise.all(split.files!.map(async (output) => (await extract(output)).getPageCount())),
  ).toEqual([1, 1])
  const selection = await invoke('extract-pdf-pages', [original], { pages: '2' })
  expect((await extract(selection.files![0])).getPage(0).getWidth()).toBe(260)
  const reordered = await invoke('reorder-pdf-pages', [original], { pages: '2, 1' })
  expect((await extract(reordered.files![0])).getPages().map((page) => page.getWidth())).toEqual([260, 160])
  const removed = await invoke('remove-pdf-pages', [original], { pages: '2' })
  expect((await extract(removed.files![0])).getPages().map((page) => page.getWidth())).toEqual([160])
  const rotated = await invoke('rotate-pdf', [original], { pages: '2', rotation: '90' })
  expect((await extract(rotated.files![0])).getPages().map((page) => page.getRotation().angle)).toEqual([
    0, 90,
  ])
  expect((await extract(original)).getPageCount()).toBe(2)
})

test('supported form edits and PDF metadata survive reparsing', async () => {
  const original = await fixture(true)
  expect((await invoke('pdf-metadata', [original])).text).toContain('Title: Original title')
  const edited = await invoke('pdf-edit-metadata', [original], { title: 'Revised title' })
  expect((await extract(edited.files![0])).getTitle()).toBe('Revised title')
  const filled = await invoke('pdf-fill-form', [original], { data: '{"name":"Alex"}' })
  expect((await extract(filled.files![0])).getForm().getTextField('name').getText()).toBe('Alex')
  const info = await invoke('pdf-fill-form', [filled.files![0]], { data: '{}' })
  expect(JSON.parse(info.text!)).toEqual({ name: 'Alex' })
  expect((await extract(original)).getTitle()).toBe('Original title')
  expect((await extract(original)).getForm().getTextField('name').getText()).toBeUndefined()
})

test('page overlays add PDF content and retain the source page geometry', async () => {
  const original = await fixture()
  for (const [id, options] of [
    ['pdf-watermark', { watermark: 'CONFIDENTIAL', size: '18', opacity: '40' }],
    ['pdf-page-numbers', { start: '4', size: '12' }],
  ] as const) {
    const changed = await invoke(id, [original], options)
    const doc = await extract(changed.files![0])
    expect(doc.getPages().map((page) => page.getWidth())).toEqual([160, 260])
    expect(doc.getPages().every((page) => Boolean(page.node.Contents()))).toBe(true)
  }
})

test('rejects invalid data, removing all pages and unsafe assembly', async () => {
  const original = await fixture()
  await expect(invoke('split-pdf', [new File(['garbage'], 'wrong.pdf')])).rejects.toThrow('signature')
  await expect(invoke('split-pdf', [new File(['%PDF-1.7 invalid'], 'broken.pdf')])).rejects.toThrow(
    'could not be read',
  )
  await expect(invoke('remove-pdf-pages', [original], { pages: '1-2' })).rejects.toThrow('at least one page')
  await expect(invoke('merge-pdf', [original, await fixture(true)])).rejects.toThrow('cannot safely preserve')
  const tagged = await extract(original)
  tagged.catalog.set(PDFName.of('StructTreeRoot'), PDFString.of('structure'))
  await expect(
    invoke('split-pdf', [new File([new Uint8Array(await tagged.save())], 'tagged.pdf')]),
  ).rejects.toThrow('structured content')
})
