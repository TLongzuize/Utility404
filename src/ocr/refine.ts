import { correctUnevenPaper } from './lighting'

type Reading = { text: string; score: number }
type ReadPixels = (pixels: Uint8ClampedArray, width: number, height: number) => Reading

export function smallPrint(width: number, height: number) {
  return height <= 56 && width >= 2 * height && width <= 2048
}

// Bilinear interpolation at pixel centers, independent of browser canvas filters.
// Only used on small strips. The source is already composited onto white.
function doubleSize(data: Uint8ClampedArray, width: number, height: number) {
  const output = new Uint8ClampedArray(data.length * 4)
  for (let y = 0; y < height * 2; y++) {
    const row = y >> 1
    const otherRow = Math.min(height - 1, Math.max(0, row + (y % 2 ? 1 : -1)))
    for (let x = 0; x < width * 2; x++) {
      const col = x >> 1
      const otherCol = Math.min(width - 1, Math.max(0, col + (x % 2 ? 1 : -1)))
      const source = 4 * (row * width + col)
      const dx = (otherCol - col) * 4
      const dy = (otherRow - row) * width * 4
      const target = 4 * (y * width * 2 + x)
      for (let channel = 0; channel < 3; channel++) {
        const i = source + channel
        output[target + channel] =
          (9 * data[i] + 3 * data[i + dx] + 3 * data[i + dy] + data[i + dx + dy]) / 16
      }
      output[target + 3] = 255
    }
  }
  return output
}

// For page-shaped scans, vertical text produces concentrated columns of ink.
// Bound sampling even on very large pages and skip blank or dense photographs.
export function printDirection(data: Uint8ClampedArray, width: number, height: number) {
  const step = Math.max(1, Math.ceil(Math.max(width, height) / 768))
  const rows = new Uint16Array(Math.ceil(height / step))
  const cols = new Uint16Array(Math.ceil(width / step))
  let ink = 0
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < cols.length; x++) {
      const i = (y * width + x) * step * 4
      if (data[i] + data[i + 1] + data[i + 2] >= 480) continue
      rows[y]++
      cols[x]++
      ink++
    }
  }
  if (ink < 32 || ink > rows.length * cols.length * 0.4) return undefined
  const concentration = (counts: Uint16Array) => counts.reduce((sum, n) => sum + n * n, 0) * counts.length
  const horizontal = concentration(rows)
  const vertical = concentration(cols)
  if (vertical > 1.5 * horizontal) return 'vertical'
  // Accents spread ink across more rows. A wide strip also suggests a line.
  if (horizontal > (width >= 2 * height ? 1.2 : 1.5) * vertical) return 'horizontal'
  return undefined
}

// A bilingual block can lose a diacritic when the previous line switches
// language. Only recheck clearly separated, already accented lines. Preserve
// spelling, punctuation, line breaks and every existing combining mark.
function recoverMarks(
  best: Reading,
  data: Uint8ClampedArray,
  width: number,
  height: number,
  read: ReadPixels,
) {
  const lines = best.text.split('\n')
  if (
    lines.length < 2 ||
    lines.length > 8 ||
    lines.some((line) => !line.trim()) ||
    width * height > 1_000_000
  )
    return best
  const gap = Math.max(8, Math.ceil(height / lines.length / 10))
  const bounds = [0]
  let last = -1
  for (let y = 0; y < height; y++) {
    let ink = 0
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x)
      if (data[i] + data[i + 1] + data[i + 2] < 480) ink++
    }
    if (ink < Math.max(1, width / 512)) continue
    if (last >= 0 && y - last > gap) bounds.push(Math.floor((last + y + 1) / 2))
    last = y
  }
  if (bounds.length !== lines.length) return best
  bounds.push(height)
  for (const [index, line] of lines.entries()) {
    if (!/\p{Mark}/u.test(line.normalize('NFD'))) continue
    const top = bounds[index],
      bottom = bounds[index + 1]
    const candidate = read(data.subarray(top * 4 * width, bottom * 4 * width), width, bottom - top)
    if (candidate.score <= best.score || candidate.score < 85) continue
    const original = Array.from(line.normalize('NFC'))
    const updated = Array.from(candidate.text.normalize('NFC'))
    if (updated.length !== original.length) continue
    if (
      original.every(
        (c, i) =>
          c === updated[i] ||
          (/^[a-z]$/i.test(c) && updated[i].normalize('NFD').replace(/\p{Mark}/gu, '') === c),
      )
    )
      lines[index] = candidate.text
  }
  return { ...best, text: lines.join('\n') }
}

export function recognizePrint(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  language: string,
  canEnlarge: boolean,
  read: ReadPixels,
) {
  let best = read(data, width, height)
  if (best.score < 90 && correctUnevenPaper(data, width, height)) {
    const lit = read(data, width, height)
    if (!best.text || lit.score >= best.score + 4) best = lit
  }
  if (canEnlarge && best.score < 90) {
    const larger = read(doubleSize(data, width, height), width * 2, height * 2)
    if (larger.score >= Math.max(65, best.score + 4) && larger.text.length >= 3) best = larger
  }
  const direction = best.score < 65 ? printDirection(data, width, height) : undefined
  if (direction === 'horizontal') {
    // Reverse whole RGBA pixels only. Keep the original for bilingual recovery.
    const turned = new Uint32Array(data.buffer, data.byteOffset, width * height).slice().reverse()
    const candidate = read(new Uint8ClampedArray(turned.buffer), width, height)
    if (candidate.score >= 85 && candidate.text.length >= 3) return candidate
  } else if (best.score < 65 && (height > width * 1.5 || direction === 'vertical')) {
    const minimum = Math.max(65, best.score + 10)
    const from = new Uint32Array(data.buffer, data.byteOffset, width * height)
    const rotated = new Uint32Array(from.length)
    for (const clockwise of [true, false]) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const index = x * height + height - 1 - y
          rotated[clockwise ? index : from.length - 1 - index] = from[y * width + x]
        }
      }
      const candidate = read(new Uint8ClampedArray(rotated.buffer), height, width)
      if (candidate.score >= minimum && candidate.score > best.score && candidate.text.length >= 3)
        best = candidate
    }
    return best
  }
  if (language === 'vie+eng' && best.text.includes('\n')) {
    best = recoverMarks(best, data, width, height, read)
  }
  return best
}
