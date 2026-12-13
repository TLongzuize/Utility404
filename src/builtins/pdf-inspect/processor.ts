import { PDFDocument } from 'pdf-lib'
import { pdfBytes } from '../../engine/pdf-pages'
import type { Processor } from '../../engine/types'
export const process: Processor = async (_, { files }) => {
  const doc = await PDFDocument.load(await pdfBytes(files[0]), {
    updateMetadata: false,
    throwOnInvalidObject: true,
  })
  const pages = doc.getPages().map((page, i) => ({
    page: i + 1,
    media: page.getMediaBox(),
    crop: page.getCropBox(),
    rotation: page.getRotation().angle,
    annotations: page.node.Annots()?.size() ?? 0,
  }))
  if (!pages.length) throw Error('No pages.')
  return { text: JSON.stringify(pages, null, 2) }
}
