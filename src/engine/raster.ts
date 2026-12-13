import { checkMemory } from './memory'

export type RasterMime = 'image/png' | 'image/jpeg' | 'image/webp'
const ascii = (bytes: Uint8Array, start: number, length: number) =>
  String.fromCharCode(...bytes.subarray(start, start + length))

export async function sniffRaster(file: Blob): Promise<RasterMime> {
  const bytes = new Uint8Array(await file.slice(0, 33).arrayBuffer())
  if (
    bytes.length >= 24 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte) &&
    ascii(bytes, 12, 4) === 'IHDR'
  ) {
    let offset = 8
    while (offset + 8 <= file.size) {
      const header = new DataView(await file.slice(offset, offset + 8).arrayBuffer())
      const type = header.getUint32(4)
      if (type === 0x6163544c) throw new Error('Animated PNG is unsupported by this tool.')
      if (type === 0x49444154 || type === 0x49454e44) break
      offset += header.getUint32(0) + 12
    }
    return 'image/png'
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    if (ascii(bytes, 12, 4) === 'VP8X' && bytes[20] & 2)
      throw new Error('Animated WebP is unsupported by this tool.')
    return 'image/webp'
  }
  throw new Error('Choose a JPEG, PNG or WebP image with a valid file signature.')
}

export async function checkedRasterType(file: Blob) {
  const mime = await sniffRaster(file)
  await checkRasterHeader(file, mime)
  return mime
}

export async function decodeRaster(file: Blob) {
  const mime = await checkedRasterType(file)
  if (typeof createImageBitmap !== 'function')
    throw new Error('This browser cannot decode images in a worker.')
  let image: ImageBitmap
  try {
    image = await createImageBitmap(file.slice(0, file.size, mime))
  } catch {
    throw new Error('The browser could not decode this image. Check the format or try a smaller image.')
  }
  try {
    checkCanvasMemory(image.width, image.height)
  } catch (error) {
    image.close()
    throw error
  }
  return { mime, image }
}

async function checkRasterHeader(file: Blob, mime: RasterMime) {
  const view = new DataView(await file.slice(0, mime === 'image/jpeg' ? 256 * 1024 : 30).arrayBuffer())
  if (mime === 'image/png' && view.byteLength >= 24)
    return checkCanvasMemory(view.getUint32(16), view.getUint32(20))
  if (mime === 'image/webp' && view.byteLength >= 30) {
    if (view.getUint32(12) === 0x56503858) {
      return checkCanvasMemory(
        1 + (view.getUint32(23, true) & 0xffffff),
        1 + (view.getUint32(26, true) & 0xffffff),
      )
    }
    if (view.getUint32(12) === 0x5650384c) {
      const geometry = view.getUint32(21, true)
      return checkCanvasMemory(1 + (geometry & 0x3fff), 1 + ((geometry >>> 14) & 0x3fff))
    }
    if (view.getUint32(12) === 0x56503820) {
      return checkCanvasMemory(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff)
    }
  }
  if (mime !== 'image/jpeg') return
  // This bounded probe covers typical JPEG headers. Unusual headers are checked after decode.
  for (let offset = 2; offset + 9 <= view.byteLength && view.getUint8(offset) === 0xff;) {
    const marker = view.getUint8(offset + 1)
    if (marker === 0xff) {
      offset++
      continue
    }
    if (marker === 0xda || marker === 0xd9) break
    const length = view.getUint16(offset + 2)
    if (length < 2) break
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
      return checkCanvasMemory(view.getUint16(offset + 7), view.getUint16(offset + 5))
    }
    offset += 2 + length
  }
}

export function checkCanvasMemory(width: number, height: number) {
  // Allow several simultaneously live RGBA surfaces for decoding, rendering and encoding.
  checkMemory(width * height * 16)
}

export function canvas2d(width: number, height: number) {
  checkCanvasMemory(width, height)
  if (typeof OffscreenCanvas === 'undefined')
    throw new Error('This browser has no worker canvas. Try a current browser with OffscreenCanvas support.')
  try {
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')
    if (!context || canvas.width !== width || canvas.height !== height) throw new Error('Canvas unavailable')
    return { canvas, context }
  } catch {
    throw new Error('The selected dimensions exceed this browser’s canvas capacity.')
  }
}

export function drawFitted(
  context: OffscreenCanvasRenderingContext2D,
  image: ImageBitmap,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const factor = Math.min(width / image.width, height / image.height)
  const w = image.width * factor
  const h = image.height * factor
  context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
}
