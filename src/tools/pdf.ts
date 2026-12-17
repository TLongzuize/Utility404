import {
  degrees,
  PDFCheckBox,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  PDFName,
  PDFRadioGroup,
  PDFSignature,
  PDFTextField,
  rgb,
  StandardFonts,
  type PDFPage,
} from 'pdf-lib'
import { canvas2d, decodeRaster } from '../engine/raster'
import { pdfBytes, pdfPages } from '../engine/pdf-pages'
import type { JobResult, Options, Processor, Report } from '../engine/types'
import { number, safeName, stem } from '../engine/validation'
import { messageDetail, userError } from '../engine/messages'

import { prepareAssembly } from './pdf-assembly'
import { pdfJpeg } from './jpeg'
import { checkMemory, MemoryLimitError } from '../engine/memory'

const pdfMime = 'application/pdf'
const range = (options: Options, document: PDFDocument, required = false) =>
  pdfPages(options.pages ?? '', document.getPageCount(), required)

async function open(file: File) {
  const bytes = await pdfBytes(file)
  try {
    const document = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true })
    if (!document.getPageCount()) throw new Error('No pages')
    checkMemory(
      bytes.byteLength * 3 +
        document.getPageCount() * 8192 +
        document.context.enumerateIndirectObjects().length * 512,
    )
    return document
  } catch (error) {
    if (error instanceof MemoryLimitError) throw error
    throw userError('{file} could not be read. Choose a valid PDF without encryption.', { file: file.name })
  }
}

function checkEditable(document: PDFDocument) {
  const forms = document.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict)
  if (
    forms &&
    (forms.has(PDFName.of('XFA')) ||
      document
        .getForm()
        .getFields()
        .some((item) => item instanceof PDFSignature))
  ) {
    throw new Error('This tool cannot edit signed PDFs, signature fields or XFA forms.')
  }
  if (document.catalog.has(PDFName.of('Perms')))
    throw new Error('This document has editing permissions or signatures that this tool cannot preserve.')
}

async function openForAssembly(file: File, options: Options) {
  const document = await open(file)
  try {
    checkEditable(document)
    prepareAssembly(document, options.portableCopy === 'true')
  } catch (error) {
    throw userError('{file}: {reason}', { file: file.name, reason: messageDetail(error) })
  }
  return document
}

async function save(document: PDFDocument, name: string) {
  const bytes = await document.save({ updateFieldAppearances: false })
  return new File([new Uint8Array(bytes)], safeName(name), { type: pdfMime })
}

async function imagePdf(files: File[], options: Options, report: Report) {
  const document = await PDFDocument.create()
  let retained = 0
  const margin = number(options.margin, 'a margin', 0, 200, false)
  for (const [index, file] of files.entries()) {
    const { image, mime } = await decodeRaster(file)
    try {
      checkMemory(retained * 3 + file.size * 2 + image.width * image.height * 16)
      const jpeg = mime === 'image/jpeg' ? await pdfJpeg(new Uint8Array(await file.arrayBuffer())) : undefined
      let embedded
      if (jpeg) {
        embedded = await document.embedJpg(jpeg.data)
        retained += jpeg.data.length
      } else {
        const { canvas, context } = canvas2d(image.width, image.height)
        context.drawImage(image, 0, 0)
        const encoded = await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
        canvas.width = canvas.height = 0
        embedded = await document.embedPng(encoded)
        retained += image.width * image.height * 4
      }
      checkMemory(retained * 4)
      const paper: [number, number] =
        options.paper === 'image'
          ? [image.width * 0.75 + margin * 2, image.height * 0.75 + margin * 2]
          : options.paper === 'letter'
            ? [612, 792]
            : [595.28, 841.89]
      const page = document.addPage(paper)
      const factor = Math.min((paper[0] - 2 * margin) / image.width, (paper[1] - 2 * margin) / image.height)
      const width = image.width * factor
      const height = image.height * factor
      // PDF rotates about the lower-left corner. Translate into the same
      // centered display box used for the browser's oriented bitmap.
      const angle = jpeg?.angle ?? 0
      const quarter = Math.abs(angle) === 90
      page.drawImage(embedded, {
        x: (paper[0] - width) / 2 + (angle === 90 || angle === 180 ? width : 0),
        y: (paper[1] - height) / 2 + (angle === -90 || angle === 180 ? height : 0),
        width: quarter ? height : width,
        height: quarter ? width : height,
        rotate: degrees(angle),
      })
    } finally {
      image.close()
    }
    report(index + 1, files.length)
  }
  return save(document, 'images.pdf')
}

async function assemble(id: string, files: File[], options: Options, report: Report): Promise<File[]> {
  if (id === 'merge-pdf') {
    const result = await PDFDocument.create()
    for (const [index, file] of files.entries()) {
      const input = await openForAssembly(file, options)
      for (const page of await result.copyPages(input, input.getPageIndices())) result.addPage(page)
      report(index + 1, files.length)
    }
    return [await save(result, 'merged.pdf')]
  }
  const source = await openForAssembly(files[0], options)
  const selected = range(options, source, id !== 'split-pdf')
  if (id === 'split-pdf') {
    const outputs: File[] = []
    let retained = files[0].size * 4
    for (const [index, selection] of selected.entries()) {
      const result = await PDFDocument.create()
      const [page] = await result.copyPages(source, [selection])
      result.addPage(page)
      outputs.push(await save(result, `${stem(files[0].name)}-page-${selection + 1}.pdf`))
      retained += outputs[index].size
      checkMemory(retained)
      report(index + 1, selected.length)
    }
    return outputs
  }
  if (options.portableCopy === 'true' && (id === 'remove-pdf-pages' || id === 'reorder-pdf-pages')) {
    const omit = new Set(selected)
    const order = id === 'remove-pdf-pages' ? source.getPageIndices().filter((n) => !omit.has(n)) : selected
    if (!order.length) throw new Error('Keep at least one page in the output PDF.')
    if (id === 'reorder-pdf-pages' && order.length !== source.getPageCount())
      throw new Error('Enter every page exactly once to reorder the document.')
    const result = await PDFDocument.create()
    for (const page of await result.copyPages(source, order)) result.addPage(page)
    return [
      await save(
        result,
        stem(files[0].name) + (id === 'remove-pdf-pages' ? '-pages-removed.pdf' : '-reordered.pdf'),
      ),
    ]
  }
  if (id === 'remove-pdf-pages') {
    if (selected.length === source.getPageCount())
      throw new Error('Keep at least one page in the output PDF.')
    for (const index of selected.toSorted((a, b) => b - a)) source.removePage(index)
    return [await save(source, `${stem(files[0].name)}-pages-removed.pdf`)]
  }
  if (id === 'reorder-pdf-pages') {
    const original = source.getPages()
    if (selected.length !== original.length)
      throw new Error('Enter every page exactly once to reorder the document.')
    for (let index = original.length - 1; index >= 0; index--) source.removePage(index)
    for (const index of selected) source.addPage(original[index])
    return [await save(source, `${stem(files[0].name)}-reordered.pdf`)]
  }
  const result = await PDFDocument.create()
  for (const page of await result.copyPages(source, selected)) result.addPage(page)
  return [await save(result, `${stem(files[0].name)}-extracted.pdf`)]
}

function metadata(document: PDFDocument): JobResult {
  const facts: [string, string][] = [
    ['Pages', String(document.getPageCount())],
    ['Title', document.getTitle() ?? ''],
    ['Author', document.getAuthor() ?? ''],
    ['Subject', document.getSubject() ?? ''],
    ['Creator', document.getCreator() ?? ''],
    ['Producer', document.getProducer() ?? ''],
    ['Keywords', document.getKeywords() ?? ''],
    ['Created', document.getCreationDate()?.toISOString() ?? ''],
    ['Modified', document.getModificationDate()?.toISOString() ?? ''],
  ]
  return { facts, text: facts.map(([key, value]) => `${key}: ${value}`).join('\n') }
}

function editMetadata(doc: PDFDocument, options: Options) {
  const clear = options.clearBlank === 'true'
  if (options.title || clear) doc.setTitle(options.title)
  if (options.author || clear) doc.setAuthor(options.author)
  if (options.subject || clear) doc.setSubject(options.subject)
  if (options.keywords || clear)
    doc.setKeywords(
      options.keywords
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    )
}

async function useForm(doc: PDFDocument, source: string): Promise<JobResult | undefined> {
  const form = doc.getForm()
  const fields = form.getFields()
  if (!fields.length) throw new Error('This document has no supported AcroForm fields.')
  const input: unknown = JSON.parse(source)
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Error('Enter a JSON object with field names and values.')
  const entries = Object.entries(input)
  if (!entries.length)
    return {
      text: JSON.stringify(
        Object.fromEntries(
          fields.map((item) => {
            if (item instanceof PDFCheckBox) return [item.getName(), item.isChecked()]
            if (item instanceof PDFRadioGroup) return [item.getName(), item.getSelected() ?? '']
            if (item instanceof PDFDropdown)
              return [
                item.getName(),
                item.getSelected().length > 1 ? item.getSelected() : (item.getSelected()[0] ?? ''),
              ]
            return [item.getName(), item instanceof PDFTextField ? (item.getText() ?? '') : null]
          }),
        ),
        null,
        2,
      ),
    }
  for (const [name, value] of entries) {
    const item = form.getFieldMaybe(name)
    if (!item || item.isReadOnly()) throw new Error(`The field “${name}” is missing or read-only.`)
    if (item instanceof PDFTextField && typeof value === 'string') item.setText(value)
    else if (item instanceof PDFCheckBox && typeof value === 'boolean') {
      if (value) item.check()
      else item.uncheck()
    } else if (
      item instanceof PDFRadioGroup &&
      typeof value === 'string' &&
      item.getOptions().includes(value)
    )
      item.select(value)
    else if (
      item instanceof PDFDropdown &&
      (typeof value === 'string' || Array.isArray(value)) &&
      (typeof value === 'string' ? [value] : value).every((option) => item.getOptions().includes(option))
    )
      item.select(value)
    else throw new Error(`The field “${name}” does not support that value.`)
  }
  const text = entries
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter((v) => typeof v === 'string')
    .join('')
  const font = /[^ -~\r\n]/.test(text)
    ? await (await import('./pdf-watermark-font')).embedWatermarkFont(doc)
    : await doc.embedFont(StandardFonts.Helvetica)
  const supported = new Set(font.getCharacterSet())
  for (const char of text) {
    const code = char.codePointAt(0)!
    if (char !== '\n' && char !== '\r' && !supported.has(code)) {
      throw userError('The form font cannot display {code}.', {
        code: 'U+' + code.toString(16).toUpperCase(),
      })
    }
  }
  for (const [name] of entries) {
    const field = form.getField(name)
    if (field instanceof PDFTextField || field instanceof PDFDropdown) field.updateAppearances(font)
    else field.defaultUpdateAppearances(font)
  }
}

function visibleBottom(page: PDFPage, offset: number) {
  const crop = page.getCropBox()
  const angle = ((page.getRotation().angle % 360) + 360) % 360
  switch (angle) {
    case 90:
      return { x: crop.x + crop.width - offset, y: crop.y, rotate: degrees(90), full: crop.height }
    case 180:
      return {
        x: crop.x + crop.width,
        y: crop.y + crop.height - offset,
        rotate: degrees(180),
        full: crop.width,
      }
    case 270:
      return { x: crop.x + offset, y: crop.y + crop.height, rotate: degrees(270), full: crop.height }
    default:
      return { x: crop.x, y: crop.y + offset, rotate: degrees(0), full: crop.width }
  }
}

async function overlay(id: string, doc: PDFDocument, options: Options, report: Report) {
  const watermark = id === 'pdf-watermark'
  const selection = watermark ? range(options, doc) : doc.getPageIndices()
  const text = watermark ? options.watermark.trim().normalize('NFC') : ''
  if (watermark && !text) throw new Error('Enter watermark text.')
  const codePoints = Array.from(text, (character) => character.codePointAt(0)!)
  let font = await doc.embedFont(StandardFonts.Helvetica)
  const standard = new Set(font.getCharacterSet())
  if (codePoints.some((code) => !standard.has(code))) {
    try {
      const { embedWatermarkFont } = await import('./pdf-watermark-font')
      font = await embedWatermarkFont(doc)
    } catch {
      throw new Error(
        'The watermark font could not load. Install the PDF offline pack or reconnect and retry.',
      )
    }
    const supported = new Set(font.getCharacterSet())
    const missing = codePoints.find((code) => !supported.has(code))
    if (missing !== undefined) {
      throw userError('The watermark font cannot display {code}. Remove that character and try again.', {
        code: `U+${missing.toString(16).toUpperCase().padStart(4, '0')}`,
      })
    }
  }
  const requested = number(options.size, 'font size', 1, 500, false)
  const opacity = watermark ? number(options.opacity, 'opacity', 1, 100) / 100 : 1
  const start = watermark
    ? 0
    : number(options.start, 'a starting number', 0, Number.MAX_SAFE_INTEGER - selection.length + 1)
  for (const [index, pageIndex] of selection.entries()) {
    const page = doc.getPage(pageIndex)
    const label = watermark ? text : String(start + index)
    const crop = page.getCropBox()
    const base = visibleBottom(
      page,
      watermark ? Math.min(crop.width, crop.height) / 2 : Math.min(20, crop.height / 5),
    )
    const size = Math.min(requested, (base.full * 0.9) / font.widthOfTextAtSize(label, 1))
    const adjustment = (base.full - font.widthOfTextAtSize(label, size)) / 2
    const radians = (base.rotate.angle * Math.PI) / 180
    page.drawText(label, {
      x: base.x + Math.cos(radians) * adjustment,
      y: base.y + Math.sin(radians) * adjustment,
      size,
      font,
      opacity,
      rotate: base.rotate,
      color: rgb(0.18, 0.21, 0.26),
    })
    report(index + 1, selection.length)
  }
}

export const process: Processor = async (id, { files, options }, report) => {
  if (id === 'preview-pdf' || id === 'pdf-to-image' || id === 'pdf-to-text') {
    const { readPdf } = await import('./pdf-render')
    return readPdf(id, files[0], options, report)
  }
  if (id === 'image-to-pdf') return { files: [await imagePdf(files, options, report)] }
  if (['merge-pdf', 'split-pdf', 'extract-pdf-pages', 'remove-pdf-pages', 'reorder-pdf-pages'].includes(id))
    return { files: await assemble(id, files, options, report) }
  const doc = await open(files[0])
  if (id === 'pdf-metadata') return metadata(doc)
  checkEditable(doc)
  switch (id) {
    case 'rotate-pdf': {
      const angle = number(options.rotation, 'an angle', 90, 270)
      if (angle % 90) throw new Error('Choose a right-angle rotation.')
      for (const index of range(options, doc)) {
        const page = doc.getPage(index)
        page.setRotation(degrees((page.getRotation().angle + angle) % 360))
      }
      break
    }
    case 'pdf-edit-metadata':
      editMetadata(doc, options)
      break
    case 'pdf-fill-form': {
      const info = await useForm(doc, options.data)
      if (info) return info
      break
    }
    case 'pdf-page-numbers':
    case 'pdf-watermark':
      await overlay(id, doc, options, report)
      break
    default:
      throw new Error('Unknown PDF utility.')
  }
  return { files: [await save(doc, `${stem(files[0].name)}-${id.replace(/^pdf-/, '')}.pdf`)] }
}
