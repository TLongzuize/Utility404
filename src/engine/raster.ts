export type RasterMime = 'image/png' | 'image/jpeg' | 'image/webp'
const ascii = (bytes: Uint8Array, start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length))

export async function sniffRaster(file: Blob): Promise<RasterMime> {
  const bytes = new Uint8Array(await file.slice(0, 33).arrayBuffer())
  if (bytes.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte) && ascii(bytes, 12, 4) === 'IHDR') {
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
    if (ascii(bytes, 12, 4) === 'VP8X' && (bytes[20] & 2)) throw new Error('Animated WebP is unsupported by this tool.')
    return 'image/webp'
  }
  throw new Error('Choose a JPEG, PNG or WebP image with a valid file signature.')
}

export async function decodeRaster(file: Blob) {
  const mime = await sniffRaster(file)
  if (typeof createImageBitmap !== 'function') throw new Error('This browser cannot decode images in a worker.')
  try {
    return { mime, image: await createImageBitmap(file.slice(0, file.size, mime)) }
  } catch {
    throw new Error('The browser could not decode this image. Check the format or try a smaller image.')
  }
}

export function canvas2d(width: number, height: number) {
  if (typeof OffscreenCanvas === 'undefined') throw new Error('This browser has no worker canvas. Try a current browser with OffscreenCanvas support.')
  try {
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')
    if (!context || canvas.width !== width || canvas.height !== height) throw new Error('Canvas unavailable')
    return { canvas, context }
  } catch {
    throw new Error('The selected dimensions exceed this browser’s canvas capacity.')
  }
}

export function drawFitted(context: OffscreenCanvasRenderingContext2D, image: ImageBitmap, x: number, y: number, width: number, height: number) {
  const factor = Math.min(width / image.width, height / image.height)
  const w = image.width * factor
  const h = image.height * factor
  context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
}
