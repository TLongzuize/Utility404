import { test, expect } from 'vitest'
import { correctUnevenPaper } from '../../src/ocr/lighting'
function sheet(dark: number, bright: number) {
  const pixels = new Uint8ClampedArray(64 * 32 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    const v = (i / 4) % 64 < 32 ? dark : bright
    pixels.set([v, v, v, 255], i)
  }
  return pixels
}
test('uneven paper recovery ignores blanks, lighting alone, dark scenes and invalid dimensions', () => {
  for (const pixels of [
    sheet(255, 255),
    sheet(125, 210),
    sheet(31, 240),
    sheet(8, 33),
    new Uint8ClampedArray(2),
  ]) {
    const original = pixels.slice()
    expect(correctUnevenPaper(pixels, 64, 32)).toBe(false)
    expect(pixels).toEqual(original)
  }
})
test('uneven paper recovery restores the shaded background without recoloring black ink or alpha', () => {
  const pixels = sheet(120, 255)
  pixels.set([0, 0, 0, 255], 4)
  expect(correctUnevenPaper(pixels, 64, 32)).toBe(true)
  expect([...pixels.slice(0, 12)]).toEqual([255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255])
})
