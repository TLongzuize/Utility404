import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { pageText } from '../../src/tools/pdf-text'
import { pdfJpeg } from '../../src/tools/jpeg'
import { processorError, renderMessage } from '../../src/engine/messages'
import { auditStrings } from '../../src/app/vi-audit'

const run = (str: string, left: number, width: number, y = 657.8) => ({
  str,
  width,
  height: 11,
  dir: 'ltr',
  transform: [11, 0, 0, 11, left, y],
  hasEOL: false,
})
test('Writer fallback fonts fill whitespace slots on one baseline, including a single long run', () => {
  const line = [
    run('Hóa đ', 90.1, 27.24),
    run(' ', 117.34, 6.69),
    run('n QA404 – Nguy n Văn Đ', 124.02, 117.96),
    run(' ', 241.99, 7.43),
    run('c, Đà N ng', 249.41, 49.85),
    run('ơ', 117.35, 6.68),
    run(' ', 124.03, 75.76),
    run('ễ', 199.78, 5.88),
    run(' ', 205.67, 36.4),
    run('ứ', 242.07, 7.44),
    run(' ', 249.5, 32.15),
    run('ẵ', 281.66, 6.19),
  ]
  expect(pageText([...line, run('Dòng cu i 12345', 90.1, 80.22, 633), run('ố', 128.1, 6.35, 633)])).toBe(
    'Hóa đơn QA404 – Nguyễn Văn Đức, Đà Nẵng\nDòng cuối 12345',
  )
})
test('separate baselines, RTL and unrelated overlaps are not reordered', () => {
  expect(pageText([run('a b', 0, 15), run('ê', 5, 5, 18)])).toBe('a b\nê')
  expect(pageText([run('a b', 0, 15), { ...run('ê', 5, 5), dir: 'rtl' }])).toBe('a b ê')
  expect(pageText([run('a b', 0, 15), run('text', 5, 5)])).toBe('a b text')
})
test('PDF optimization removes the entire Exif segment, respects orientation and rejects untrusted trailing bytes', async () => {
  const input = await readFile('tests/fixtures/oriented.jpg')
  const jpeg = await pdfJpeg(input)
  expect(jpeg?.angle).toBe(-90)
  expect(Buffer.from(jpeg!.data).includes('U404 Synthetic')).toBe(false)
  expect(await pdfJpeg(Buffer.concat([input, Buffer.from('unrelated')]))).toBeUndefined()
  expect(await pdfJpeg(input.slice(0, 25))).toBeUndefined()
})
test('localized parser errors preserve coordinates without echoing the input', () => {
  for (const [tool, error, expected] of [
    ['json-formatter', new SyntaxError('bad input at line 7 column 4'), 'dòng 7, cột 4'],
    ['regex-test', new SyntaxError('bad input'), 'Biểu thức chính quy'],
    ['time-zone', new RangeError('bad input'), 'múi giờ'],
  ] as const) {
    const message = renderMessage(processorError(tool, error), (key) => auditStrings[key] ?? key)
    expect(message).toContain(expected)
    expect(message).not.toContain('bad input')
  }
})

test('Writer keeps spaces on either side of an accented fallback span', () => {
  const line = [
    run('Th', 140, 10),
    run(' ', 150, 9.8),
    run('c m', 159.9, 20.2),
    run(' ', 180, 9.1),
    run('n', 189.1, 6.1),
    run('ư', 150.1, 7.4),
    run(' ', 157.5, 7.2),
    run('ả', 164.7, 6.2),
    run(' ', 170.9, 11.6),
    run('ơ', 182.5, 6.7),
  ]
  expect(pageText(line)).toBe('Thư cảm ơn')
  expect(pageText([run('Lúc', 90, 17), run(' ', 107, 2.5), run('08:15', 109.5, 26)])).toBe('Lúc 08:15')
})
test('Writer may start a second run of overprinted accents after a hyperlink boundary', () => {
  const line = [
    run('S', 90.1, 5.5),
    run(' ', 95.6, 8.7),
    run('tay:', 104.3, 17.5),
    run('ổ', 95.6, 6.3),
    run(' ', 101.9, 22.4),
    run('H', 124.3, 7.6),
    run(' ', 131.8, 14.1),
    run('ng d n đ i tr', 145.9, 61),
    run('ướ', 131.8, 14.1),
    run(' ', 145.9, 20.1),
    run('ẫ', 166, 6.2),
    run(' ', 172.2, 14.6),
    run('ổ', 186.8, 6.3),
    run(' ', 193.2, 13.7),
    run('ả', 206.9, 6.2),
  ]
  expect(pageText(line)).toBe('Sổ tay: Hướng dẫn đổi trả')
  expect(pageText([run('n m', 0, 15), run('ab', 5, 5)])).toBe('n m ab')
})
