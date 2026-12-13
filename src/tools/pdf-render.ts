import { getDocument, PDFWorker, VerbosityLevel } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { checkMemory } from '../engine/memory'
import { canvas2d, checkCanvasMemory } from '../engine/raster'
import { pdfBytes, pdfPages } from '../engine/pdf-pages'
import { pdfAsset } from '../engine/pdf-assets'
import type { JobResult, Options, Report } from '../engine/types'
import { number, safeName, stem } from '../engine/validation'

class WorkerCanvasFactory {
  create(width: number, height: number) {
    return canvas2d(width, height)
  }
  reset(target: ReturnType<typeof canvas2d>, width: number, height: number) {
    checkCanvasMemory(width, height)
    target.canvas.width = width
    target.canvas.height = height
  }
  destroy(target: { canvas: OffscreenCanvas | null; context: OffscreenCanvasRenderingContext2D | null }) {
    if (target.canvas) {
      target.canvas.width = 0
      target.canvas.height = 0
    }
    target.canvas = null
    target.context = null
  }
}

export async function readPdf(
  id: string,
  file: File,
  options: Options,
  report: Report,
  consume?: (ctx: OffscreenCanvasRenderingContext2D) => void,
  reserve = 0,
): Promise<JobResult> {
  const data = await pdfBytes(file)
  const nested = new Worker(new URL(workerUrl, self.location.href), { type: 'module' })
  const worker = PDFWorker.create({ port: nested, verbosity: VerbosityLevel.ERRORS })
  const loading = getDocument({
    data,
    worker,
    cMapUrl: pdfAsset('cmaps/'),
    iccUrl: pdfAsset('iccs/'),
    standardFontDataUrl: pdfAsset('standard_fonts/'),
    wasmUrl: pdfAsset('wasm/'),
    useWorkerFetch: true,
    useWasm: true,
    verbosity: VerbosityLevel.ERRORS,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: true,
    disableWorkerRendering: true,
    CanvasFactory: WorkerCanvasFactory,
  })
  try {
    const document = await loading.promise
    const indices =
      id === 'preview-pdf'
        ? [number(options.page, 'a page number', 1, document.numPages) - 1]
        : pdfPages(options.pages ?? '', document.numPages)
    const text: string[] = []
    const outputs: File[] = []
    let retained = file.size * 3
    for (const [index, pageIndex] of indices.entries()) {
      const page = await document.getPage(pageIndex + 1)
      try {
        if (id === 'pdf-to-text') {
          const content = await page.getTextContent()
          const extracted = content.items
            .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
            .join('')
            .trim()
          text.push(extracted)
        } else {
          const scale = id === 'preview-pdf' ? 1.25 : number(options.dpi, 'resolution', 96, 288) / 72
          const viewport = page.getViewport({ scale })
          checkMemory((reserve || retained) + Math.ceil(viewport.width) * Math.ceil(viewport.height) * 16)
          const { canvas, context } = canvas2d(Math.ceil(viewport.width), Math.ceil(viewport.height))
          await page.render({
            canvas: null,
            canvasContext: context as unknown as CanvasRenderingContext2D,
            viewport,
          }).promise
          if (consume) consume(context)
          else {
            const blob = await canvas.convertToBlob({ type: 'image/png' })
            retained += blob.size
            outputs.push(
              new File([blob], safeName(`${stem(file.name)}-page-${pageIndex + 1}.png`), {
                type: 'image/png',
              }),
            )
          }
          canvas.width = 0
          canvas.height = 0
        }
      } finally {
        page.cleanup()
      }
      report(index + 1, indices.length)
    }
    if (id === 'pdf-to-text') {
      if (!text.some(Boolean))
        throw new Error('The selected pages have no readable text layer. Scanned pages require OCR.')
      return { text: text.join('\n\n\f\n\n') }
    }
    return { files: outputs }
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException')
      throw new Error('This tool does not open password-protected PDFs.', { cause: error })
    throw error
  } finally {
    try {
      await loading.destroy()
    } finally {
      worker.destroy()
      nested.terminate()
    }
  }
}
