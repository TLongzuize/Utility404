import { recognizePrint, smallPrint } from './refine'
import initialize from 'tesseract.js-core/tesseract-core-lstm.js'
import assets from './assets.json'
import { canvas2d, decodeRaster } from '../engine/raster'
import { checkMemory, memoryIssue } from '../engine/memory'
import type { Processor } from '../engine/types'
const base = import.meta.env.DEV
  ? new URL('/ocr/', self.location.origin)
  : new URL(/* @vite-ignore */ '../ocr/', import.meta.url)
async function verified(name: keyof typeof assets) {
  const response = await fetch(new URL(name, base), { redirect: 'error' })
  if (!response.ok) throw Error('Install the OCR pack or reconnect and try again.')
  const data = await response.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', data)
  const hash = Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('')
  if (hash !== assets[name].sha256)
    throw Error('OCR integrity check failed. Clear cached tools and reinstall.')
  return data
}
export const process: Processor = async (id, { files, options }, report) => {
  const language = options.language
  if (!['eng', 'vie', 'vie+eng'].includes(language)) throw Error('Choose a recognition language.')
  if (
    !globalThis.crypto?.subtle ||
    typeof DecompressionStream === 'undefined' ||
    typeof WebAssembly === 'undefined'
  )
    throw Error('OCR requires HTTPS or localhost, WebAssembly and gzip support.')
  const reserve = (language.includes('+') ? 132 : 96) * 1024 ** 2 + (id === 'pdf-ocr' ? files[0].size * 3 : 0)
  checkMemory(reserve)
  const core = await initialize({ wasmBinary: await verified('core.wasm') })
  for (const lang of language.split('+')) {
    const bytes = await verified(lang === 'eng' ? 'eng.bin' : 'vie.bin')
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    core.FS.writeFile('/' + lang + '.traineddata', new Uint8Array(await new Response(stream).arrayBuffer()))
  }
  const api = new core.TessBaseAPI()
  const texts: string[] = []
  const scores: number[] = []
  let lowConfidence = false
  const recognize = (ctx: OffscreenCanvasRenderingContext2D) => {
    const { width, height } = ctx.canvas
    checkMemory(reserve + width * height * 20)
    const data = ctx.getImageData(0, 0, width, height).data
    // Optional 2x retry needs four times as many pixels in both heaps.
    const canEnlarge = smallPrint(width, height) && !memoryIssue(reserve + width * height * 100)
    const pointer = core._malloc(data.length * (canEnlarge ? 4 : 1))
    if (!pointer) throw Error('Insufficient memory for OCR.')
    try {
      const pass = (pixels: Uint8ClampedArray, w: number, h: number) => {
        core.HEAPU8.set(pixels, pointer)
        api.SetImage(pointer, w, h, 4, w * 4)
        api.SetSourceResolution(200)
        const text = api.GetUTF8Text().trim()
        return { text, score: text ? api.MeanTextConf() : 0 }
      }
      const best = recognizePrint(data, width, height, language, canEnlarge, pass)
      // Wide strips can be enlarged thumbnails, even above the retry size limit.
      if (best.score < (width >= 2 * height ? 90 : 85)) lowConfidence = true
      texts.push(best.text)
      scores.push(best.score)
    } finally {
      core._free(pointer)
    }
  }
  try {
    if (api.Init(null, language, 1) !== 0) throw Error('OCR could not initialize.')
    if (id === 'pdf-ocr') {
      const { readPdf } = await import('../tools/pdf-render')
      await readPdf(id, files[0], { ...options, dpi: '180' }, report, recognize, reserve)
    } else {
      for (const [i, file] of files.entries()) {
        const { image } = await decodeRaster(file)
        try {
          checkMemory(reserve + image.width * image.height * 20)
          const { canvas, context } = canvas2d(image.width, image.height)
          try {
            context.fillStyle = 'white'
            context.fillRect(0, 0, image.width, image.height)
            context.drawImage(image, 0, 0)
            recognize(context)
          } finally {
            canvas.width = canvas.height = 0
          }
        } finally {
          image.close()
        }
        report(i + 1, files.length)
      }
    }
    if (!texts.some(Boolean)) throw Error('No text recognized. Try a sharper, upright scan.')
    return {
      warning: lowConfidence ? { key: 'ocr.lowConfidence' } : undefined,
      text: texts.join('\n\n\f\n\n'),
      facts: [['OCR confidence (0–100)', scores.join(' · ')]],
    }
  } finally {
    api.End()
    core.destroy(api)
  }
}
