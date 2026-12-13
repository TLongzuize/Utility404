import fontkit from '@pdf-lib/fontkit'
import type { PDFDocument } from 'pdf-lib'
import { pdfAsset } from '../engine/pdf-assets'

export async function embedWatermarkFont(document: PDFDocument) {
  const response = await fetch(pdfAsset('standard_fonts/LiberationSans-Regular.ttf'))
  if (!response.ok)
    throw new Error('The watermark font could not load. Install the PDF offline pack or reconnect and retry.')
  document.registerFontkit(fontkit)
  return document.embedFont(await response.arrayBuffer(), { subset: true })
}
