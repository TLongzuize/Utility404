import type { JobResult, Options, Processor, ResultItem } from '../engine/types'
import { canvas2d, decodeRaster, drawFitted, type RasterMime } from '../engine/raster'
import { number, safeName, stem } from '../engine/validation'
import { base64ToBytes, bytesToBase64 } from './foundation'
import { messageDetail, userError } from '../engine/messages'
import { checkMemory, MemoryLimitError } from '../engine/memory'

const extension = (mime: RasterMime) => (mime === 'image/jpeg' ? 'jpg' : mime.slice(6))
const max = Number.MAX_SAFE_INTEGER
const pixels = (options: Options, key: string, min = 1, limit = max) => number(options[key], key, min, limit)

function imageFormat(options: Options, id: string): RasterMime {
  if (id === 'image-strip') return 'image/png'
  if (options.format === 'jpeg') return 'image/jpeg'
  if (options.format === 'webp') return 'image/webp'
  return 'image/png'
}

async function encoded(canvas: OffscreenCanvas, mime: RasterMime, name: string, quality?: string) {
  const settings: ImageEncodeOptions = { type: mime }
  if (mime !== 'image/png') settings.quality = number(quality, 'quality', 1, 100) / 100
  let data: Blob
  try {
    data = await canvas.convertToBlob(settings)
  } catch {
    throw new Error('The browser could not encode the result. Try smaller dimensions or a different format.')
  }
  if (data.type !== mime)
    throw userError('Your browser cannot encode {format}. Select another output format.', {
      format: mime.slice(6).toUpperCase(),
    })
  return new File([data], safeName(name), { type: mime })
}

function background(context: OffscreenCanvasRenderingContext2D, mime: RasterMime) {
  if (mime !== 'image/jpeg') return
  context.save()
  context.globalCompositeOperation = 'destination-over'
  context.fillStyle = '#fff'
  context.fillRect(0, 0, context.canvas.width, context.canvas.height)
  context.restore()
}

function filter(context: OffscreenCanvasRenderingContext2D, options: Options) {
  const image = context.getImageData(0, 0, context.canvas.width, context.canvas.height)
  const brightness = number(options.brightness, 'brightness', 0, 200) / 100
  const contrast = number(options.contrast, 'contrast', 0, 200) / 100
  for (let index = 0; index < image.data.length; index += 4) {
    const gray = image.data[index] * 0.2126 + image.data[index + 1] * 0.7152 + image.data[index + 2] * 0.0722
    for (let channel = 0; channel < 3; channel++) {
      const original = image.data[index + channel]
      const value = options.filter === 'gray' ? gray : options.filter === 'invert' ? 255 - original : original
      image.data[index + channel] = (value * brightness - 128) * contrast + 128
    }
  }
  context.putImageData(image, 0, 0)
}

function watermark(context: OffscreenCanvasRenderingContext2D, options: Options) {
  const text = options.watermark?.trim()
  if (!text) throw new Error('Enter watermark text.')
  const { width, height } = context.canvas
  const margin = Math.max(2, Math.min(width, height) * 0.04)
  const size = Math.max(4, Math.round(Math.min(width, height) * 0.07))
  context.font = `bold ${size}px sans-serif`
  context.globalAlpha = number(options.opacity, 'opacity', 1, 100) / 100
  context.textBaseline = 'middle'
  context.lineWidth = Math.max(1, size / 12)
  context.strokeStyle = '#000'
  context.fillStyle = '#fff'
  const x = options.position === 'top' ? margin : options.position === 'center' ? width / 2 : width - margin
  const y =
    options.position === 'top'
      ? margin + size / 2
      : options.position === 'center'
        ? height / 2
        : height - margin - size / 2
  context.textAlign = options.position === 'top' ? 'left' : options.position === 'center' ? 'center' : 'right'
  context.strokeText(text, x, y, Math.max(1, width - 2 * margin))
  context.fillText(text, x, y, Math.max(1, width - 2 * margin))
}

async function transform(id: string, file: File, options: Options) {
  const { image } = await decodeRaster(file)
  const mime = imageFormat(options, id)
  let { width, height } = image
  let x = 0
  let y = 0
  const rotation = id === 'image-rotate' ? number(options.rotation, 'rotation', 0, 270) : 0
  try {
    if (id === 'image-resize') {
      width = pixels(options, 'width')
      height = pixels(options, 'height')
      if (options.fit !== 'stretch') {
        const factor = Math.min(width / image.width, height / image.height)
        width = Math.max(1, Math.round(image.width * factor))
        height = Math.max(1, Math.round(image.height * factor))
      }
    } else if (id === 'image-crop') {
      x = pixels(options, 'x', 0, width - 1)
      y = pixels(options, 'y', 0, height - 1)
      width = pixels(options, 'width', 1, width - x)
      height = pixels(options, 'height', 1, height - y)
    }
    if (rotation % 90 !== 0) throw new Error('Choose a right-angle rotation.')
    if (rotation % 180 !== 0) [width, height] = [height, width]
    const { canvas, context } = canvas2d(width, height)
    if (id === 'image-crop') context.drawImage(image, x, y, width, height, 0, 0, width, height)
    else if (id === 'image-rotate') {
      context.translate(width / 2, height / 2)
      context.rotate((rotation * Math.PI) / 180)
      context.scale(options.flip === 'x' ? -1 : 1, options.flip === 'y' ? -1 : 1)
      context.drawImage(image, -image.width / 2, -image.height / 2)
      context.resetTransform()
    } else context.drawImage(image, 0, 0, width, height)
    if (id === 'image-filter') filter(context, options)
    if (id === 'image-watermark') watermark(context, options)
    context.globalAlpha = 1
    background(context, mime)
    return await encoded(
      canvas,
      mime,
      `${stem(file.name)}-${id.slice(6)}.${extension(mime)}`,
      options.quality ?? '100',
    )
  } finally {
    image.close()
  }
}

async function palette(file: File, options: Options): Promise<JobResult> {
  const { image } = await decodeRaster(file)
  try {
    const scale = Math.min(1, 180 / Math.max(image.width, image.height))
    const { canvas, context } = canvas2d(
      Math.max(1, Math.round(image.width * scale)),
      Math.max(1, Math.round(image.height * scale)),
    )
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    const colors = new Map<number, [number, number, number, number]>()
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] < 128) continue
      const [r, g, b] = [data[index], data[index + 1], data[index + 2]]
      const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
      const [count, reds, greens, blues] = colors.get(key) ?? [0, 0, 0, 0]
      colors.set(key, [count + 1, reds + r, greens + g, blues + b])
    }
    const values = [...colors.values()]
      .sort((a, b) => b[0] - a[0])
      .slice(0, number(options.count, 'a color count', 1, 24))
    if (!values.length) throw new Error('This image has no sufficiently opaque pixels.')
    return {
      text: values
        .map(
          ([count, ...rgb]) =>
            '#' +
            rgb
              .map((value) =>
                Math.round(value / count)
                  .toString(16)
                  .padStart(2, '0'),
              )
              .join(''),
        )
        .join('\n'),
    }
  } finally {
    image.close()
  }
}

async function metadata(file: File): Promise<JobResult> {
  const { image, mime } = await decodeRaster(file)
  const facts: [string, string][] = [
    ['Format', mime],
    ['Width', String(image.width)],
    ['Height', String(image.height)],
  ]
  image.close()
  const { load } = await import('exifreader')
  const tags = load(await file.arrayBuffer())
  const details = Object.entries(tags).map(
    ([name, tag]) => `${name}: ${tag && 'description' in tag ? tag.description : ''}`,
  )
  return { facts, text: [...facts.map(([label, value]) => `${label}: ${value}`), ...details].join('\n') }
}

async function compare(files: File[]): Promise<JobResult> {
  const first = (await decodeRaster(files[0])).image
  try {
    const second = (await decodeRaster(files[1])).image
    try {
      const { width, height } = first
      if (width !== second.width || height !== second.height)
        throw new Error('Choose images with matching dimensions.')
      const { canvas, context } = canvas2d(width, height)
      context.drawImage(first, 0, 0)
      const original = context.getImageData(0, 0, width, height)
      context.clearRect(0, 0, width, height)
      context.drawImage(second, 0, 0)
      const candidate = context.getImageData(0, 0, width, height)
      let changed = 0
      for (let index = 0; index < candidate.data.length; index += 4) {
        const delta = Math.max(
          ...[0, 1, 2, 3].map((channel) =>
            Math.abs(original.data[index + channel] - candidate.data[index + channel]),
          ),
        )
        if (delta) changed++
        candidate.data[index] = delta ? 255 : 22
        candidate.data[index + 1] = delta ? 218 - Math.floor(delta / 2) : 26
        candidate.data[index + 2] = delta ? 45 : 40
        candidate.data[index + 3] = 255
      }
      context.putImageData(candidate, 0, 0)
      return {
        facts: [
          ['Different pixels', `${changed} / ${width * height}`],
          ['Changed area', `${((100 * changed) / (width * height)).toFixed(2)}%`],
        ],
        files: [await encoded(canvas, 'image/png', 'image-difference.png')],
      }
    } finally {
      second.close()
    }
  } finally {
    first.close()
  }
}

async function collage(
  files: File[],
  options: Options,
  report: Parameters<Processor>[2],
): Promise<JobResult> {
  const columns = Math.min(pixels(options, 'columns'), files.length)
  const tile = pixels(options, 'cell')
  const gap = pixels(options, 'gap', 0)
  const rows = Math.ceil(files.length / columns)
  const { canvas, context } = canvas2d(columns * tile + (columns - 1) * gap, rows * tile + (rows - 1) * gap)
  if (!/^#[\da-f]{6}$/i.test(options.background))
    throw new Error('Enter a six-digit background color such as #ffffff.')
  context.fillStyle = options.background
  context.fillRect(0, 0, canvas.width, canvas.height)
  for (const [index, file] of files.entries()) {
    const { image } = await decodeRaster(file)
    try {
      drawFitted(
        context,
        image,
        (index % columns) * (tile + gap),
        Math.floor(index / columns) * (tile + gap),
        tile,
        tile,
      )
    } finally {
      image.close()
    }
    report(index + 1, files.length)
  }
  const mime = imageFormat(options, '')
  return { files: [await encoded(canvas, mime, `collage.${extension(mime)}`, options.quality)] }
}

async function favicon(file: File): Promise<JobResult> {
  const { image } = await decodeRaster(file)
  try {
    const sizes = [16, 32, 48, 180]
    const images: File[] = []
    for (const size of sizes) {
      const { canvas, context } = canvas2d(size, size)
      drawFitted(context, image, 0, 0, size, size)
      images.push(await encoded(canvas, 'image/png', `icon-${size}.png`))
    }
    const header = new DataView(new ArrayBuffer(6 + 3 * 16))
    header.setUint16(2, 1, true)
    header.setUint16(4, 3, true)
    let offset = header.byteLength
    for (let index = 0; index < 3; index++) {
      const entry = 6 + index * 16
      header.setUint8(entry, sizes[index])
      header.setUint8(entry + 1, sizes[index])
      header.setUint16(entry + 4, 1, true)
      header.setUint16(entry + 6, 32, true)
      header.setUint32(entry + 8, images[index].size, true)
      header.setUint32(entry + 12, offset, true)
      offset += images[index].size
    }
    return {
      files: [
        new File([header.buffer, ...images.slice(0, 3)], 'favicon.ico', { type: 'image/x-icon' }),
        images[3],
      ],
    }
  } finally {
    image.close()
  }
}

export const process: Processor = async (id, { files, options, reviewBatch }, report) => {
  const file = files[0]
  switch (id) {
    case 'image-metadata':
      return metadata(file)
    case 'image-colors':
      return palette(file, options)
    case 'image-compare':
      return compare(files)
    case 'image-collage':
      return collage(files, options, report)
    case 'favicon':
      return favicon(file)
    case 'image-base64': {
      const { mime, image } = await decodeRaster(file)
      image.close()
      return { text: `data:${mime};base64,${bytesToBase64(new Uint8Array(await file.arrayBuffer()))}` }
    }
    case 'base64-image': {
      const encoded = options.text.trim().replace(/^data:image\/(?:jpeg|png|webp);base64,/i, '')
      const blob = new Blob([base64ToBytes(encoded)])
      const { mime, image } = await decodeRaster(blob)
      image.close()
      return { files: [new File([blob], `decoded.${extension(mime)}`, { type: mime })] }
    }
    case 'image-convert':
    case 'image-compress':
    case 'image-resize':
    case 'image-crop':
    case 'image-rotate':
    case 'image-strip':
    case 'image-watermark':
    case 'image-filter': {
      const results: File[] = []
      const items: ResultItem[] = []
      let outputBytes = 0
      for (const [index, input] of files.entries()) {
        try {
          if (!input.size) throw new Error('Remove empty files and try again.')
          const output = await transform(id, input, options)
          outputBytes += output.size
          checkMemory(outputBytes + output.size * 2)
          if (reviewBatch) items.push({ input: index, output: results.length })
          results.push(output)
        } catch (error) {
          const reason = messageDetail(error)
          if (!reviewBatch || error instanceof MemoryLimitError)
            throw userError('{file}: {reason}', { file: input.name, reason })
          items.push({ input: index, error: reason })
        }
        report(index + 1, files.length)
      }
      return { files: results, ...(reviewBatch && { items }) }
    }
    default:
      throw new Error('Unknown image utility.')
  }
}
