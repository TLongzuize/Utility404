import { expect, test, vi } from 'vitest'
import { recognizePrint, smallPrint, printDirection } from '../../src/ocr/refine'

function lines(vertical = false) {
  const data = new Uint8ClampedArray(128 * 96 * 4).fill(255)
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 128; x++) {
      const rank = vertical ? x : y
      if ((rank >= 10 && rank < 17) || (rank >= 65 && rank < 72)) {
        data.fill(0, (128 * y + x) * 4, (128 * y + x) * 4 + 3)
      }
    }
  return data
}

test('orientation only retries uncertain print, not blank or dense pages', () => {
  const pixels = lines(true)
  expect(printDirection(pixels, 128, 96)).toBe('vertical')
  expect(printDirection(lines(), 128, 96)).toBe('horizontal')
  for (const color of [0, 255])
    expect(printDirection(new Uint8ClampedArray(pixels.length).fill(color), 128, 96)).toBeUndefined()
  const read = vi.fn(() => ({ text: 'Đã rõ', score: 95 }))
  expect(recognizePrint(pixels, 128, 96, 'vie', false, read).text).toBe('Đã rõ')
  expect(read).toHaveBeenCalledTimes(1)
})

test('a short strip may retry at double dimensions without changing the source', () => {
  const data = new Uint8ClampedArray(220 * 30 * 4).fill(255)
  const original = data.slice()
  const read = vi.fn((pixels: Uint8ClampedArray, w: number, h: number) => {
    expect(pixels.length).toBe(w * h * 4)
    return w === 440 ? { text: 'Đà Nẵng', score: 93 } : { text: 'Đà Năng', score: 77 }
  })
  expect(smallPrint(220, 30)).toBe(true)
  expect(smallPrint(10000, 30)).toBe(false)
  expect(recognizePrint(data, 220, 30, 'vie', true, read).text).toBe('Đà Nẵng')
  expect(read).toHaveBeenCalledTimes(2)
  expect(recognizePrint(data, 220, 30, 'vie', false, read).text).toBe('Đà Năng')
  expect(read).toHaveBeenCalledTimes(3)
  expect(data).toEqual(original)
})

test('line recognition may recover a mark but cannot rewrite numbers, words or existing accents', () => {
  const source = 'Amount 407\nHọc phí: 80 đồng'
  const raw = source.replace('phí', 'phi')
  for (const [value, score, expected] of [
    ['Học phí: 80 đồng', 96, source],
    ['Học phí: 80 đồng', 88, raw],
    ['Học phí: 60 đồng', 96, raw],
    ['Hoc phí: 80 đồng', 96, raw],
    ['Học kỳ: 80 đồng', 96, raw],
  ] as const) {
    const read = vi.fn().mockReturnValueOnce({ text: raw, score: 92 }).mockReturnValue({ text: value, score })
    expect(recognizePrint(lines(), 128, 96, 'vie+eng', false, read).text).toBe(expected)
    expect(read).toHaveBeenCalledTimes(2)
  }
})

test('upside-down retry preserves RGBA channels and ignores weak or short alternatives', () => {
  const data = lines()
  data.set([11, 21, 31, 255])
  const source = data.slice()
  for (const [text, score, expected] of [
    ['Hà Nội', 92, 'Hà Nội'],
    ['Hà Nội', 84, 'raw'],
    ['Ha', 97, 'raw'],
  ] as const) {
    const read = vi.fn((pixels: Uint8ClampedArray, w: number, h: number) => {
      if (pixels === data) return { text: 'raw', score: 37 }
      expect([w, h]).toEqual([128, 96])
      expect(pixels.slice(-4)).toEqual(data.slice(0, 4))
      return { text, score }
    })
    expect(recognizePrint(data, 128, 96, 'vie', false, read).text).toBe(expected)
    expect(read).toHaveBeenCalledTimes(2)
    expect(data).toEqual(source)
  }
})
