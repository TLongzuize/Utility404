// Only for a second pass on a failed recognition. Estimate the paper level
// per tile, leaving a uniform sheet, a dark photo or a flat gradient alone.
// Work in the worker's existing RGBA copy. The original canvas stays intact.
export function correctUnevenPaper(pixels: Uint8ClampedArray, width: number, height: number) {
  if (width < 64 || height < 32 || pixels.length !== width * height * 4) return false
  const tile = 32,
    stride = Math.ceil(width / tile)
  const white = new Uint8Array(stride * Math.ceil(height / tile))
  let ink = 255
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      const light = (pixels[i] * 77 + pixels[i + 1] * 150 + pixels[i + 2] * 29) >>> 8
      const block = (y >> 5) * stride + (x >> 5)
      white[block] = Math.max(white[block], light)
      ink = Math.min(ink, light)
    }
  }
  let low = 255,
    high = 0,
    paper = 0
  for (const level of white) {
    if (level < 90) continue
    paper++
    low = Math.min(low, level)
    high = Math.max(high, level)
  }
  if (paper < white.length * 0.85 || high - low < 32 || high < 185 || ink > low - 35) return false
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      const scale = 255 / Math.max(low, white[(y >> 5) * stride + (x >> 5)])
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] *= scale
    }
  }
  return true
}
