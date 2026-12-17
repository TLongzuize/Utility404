import { expect, test, vi } from 'vitest'
import { process as dev } from '../../src/tools/developer'
import { process as security } from '../../src/tools/file-security'
import { process as stats } from '../../src/builtins/descriptive-stats/processor'
import { process as calculators } from '../../src/tools/calculators'

import { process as foundation } from '../../src/tools/foundation'

const noop = () => {}
const convert = async (text: string, mode: string) =>
  (await dev('yaml-convert', { files: [], options: { text, mode } }, noop)).text!
test('CSV retains quoted empty records and skips only physical blank lines', async () => {
  for (const newline of ['\n', '\r\n', '\r']) {
    const text = '\uFEFFA' + newline + ['1', '', '""', '"a' + newline + 'b"', '""', ''].join(newline)
    const out = await dev('csv-to-json', { files: [], options: { text, delimiter: 'auto' } }, noop)
    expect(JSON.parse(out.text!)).toEqual([{ A: '1' }, { A: '' }, { A: 'a' + newline + 'b' }, { A: '' }])
  }
})
test('YAML maps cannot overwrite a key after JSON string coercion', async () => {
  for (const text of ['1: one\n"1": string', 'data: [{true: 1, "true": 2}]', 'null: a\n"null": b']) {
    await expect(convert(text, 'toJson')).rejects.toThrow(/key/i)
  }
  expect(JSON.parse(await convert('x: &a {1: một}\ny: *a\n__proto__: ok', 'toJson'))).toEqual(
    JSON.parse('{"x":{"1":"một"},"y":{"1":"một"},"__proto__":"ok"}'),
  )
})
test('YAML conversion refuses silent overflow, underflow and decimal rounding', async () => {
  for (const token of ['9007199254740993.0', '1e400', '1e-400', '0.1234567890123456789']) {
    await expect(convert('{"n":' + token + '}', 'toYaml')).rejects.toThrow()
    await expect(convert('n: ' + token, 'toJson')).rejects.toThrow()
  }
  expect(await convert('{"id":9007199254740993,"price":1.2500,"rate":1e-5}', 'toYaml')).toContain(
    '9007199254740993',
  )
  expect(JSON.parse(await convert('x: -1.250\ny: 1.2e-4\nz: "9007199254740993"', 'toJson'))).toEqual({
    x: -1.25,
    y: 0.00012,
    z: '9007199254740993',
  })
})
test('checksum manifest references original names without allowing extra records', async () => {
  const files = ['a:b.txt', 'a_b.txt', 'Ảnh: Đà Nẵng.jpg', 'a\\b\nc\rd'].map(
    (name) => new File(['abc'], name),
  )
  const out = await security('file-checksum', { files, options: { algorithm: 'SHA-256' } }, noop)
  const sha = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  expect(out.text?.split('\n')).toEqual([
    ...files.slice(0, 3).map((f) => sha + '  ' + f.name),
    '\\' + sha + '  a\\\\b\\nc\\rd',
  ])
})
test('descriptive statistics and average agree under cancellation', async () => {
  const job = { files: [], options: { text: '-9007199254740991,1,9007199254740991' } }
  const a = await calculators('average', job, noop)
  const b = await stats('descriptive-stats', job, noop)
  expect(JSON.parse(b.text!).mean).toBe(1 / 3)
  expect(a.text).toContain('Mean: ' + JSON.parse(b.text!).mean)
})

test.each([1e-200, 1e200])('population deviation scales before squaring %s', async (x) => {
  const job = { files: [], options: { text: [-x, x].join(',') } }
  const result = await stats('descriptive-stats', job, noop)
  expect(JSON.parse(result.text!).populationDeviation).toBe(x)
})

test('one-column CSV round trips empty rows, missing keys and null cells', async () => {
  const data = [{ tên: 'Bình' }, { tên: '' }, {}, { tên: null }, { tên: 'Hà,Nội' }, { tên: '' }]
  const out = await dev('json-to-csv', { files: [], options: { text: JSON.stringify(data) } }, noop)
  expect(out.text).toBe('tên\r\nBình\r\n""\r\n""\r\n""\r\n"Hà,Nội"\r\n""')
  const back = await dev('csv-to-json', { files: [], options: { text: out.text! } }, noop)
  expect(JSON.parse(back.text!)).toEqual(data.map((row) => ({ tên: row.tên ?? '' })))
})

test('CSV respects the optional spreadsheet separator directive without consuming literal headers', async () => {
  const parse = async (text: string, delimiter = 'auto') =>
    JSON.parse((await dev('csv-to-json', { files: [], options: { text, delimiter } }, noop)).text!)
  for (const separator of [',', ';', '\t']) {
    const csv = '\uFEFFsep=' + separator + '\r\nMã' + separator + 'Tỉnh\r\n01' + separator + '"Hà Nội"'
    expect(await parse(csv)).toEqual([{ Mã: '01', Tỉnh: 'Hà Nội' }])
  }
  expect(await parse('"sep=;"\nX')).toEqual([{ 'sep=;': 'X' }])
  expect(await parse('sep=;\nX', 'comma')).toEqual([{ 'sep=;': 'X' }])
  await expect(parse('sep=;\na;b\none')).rejects.toThrow(/same number/)
})

test('sparse JSON is checked against expanded CSV size before allocating the rows', async () => {
  vi.stubGlobal('navigator', { deviceMemory: 0.5 })
  try {
    const text = JSON.stringify(Array.from({ length: 3600 }, (_, i) => ({ ['c' + i]: i })))
    await expect(dev('json-to-csv', { files: [], options: { text } }, noop)).rejects.toThrow(
      /CSV would be too large/,
    )
  } finally {
    vi.unstubAllGlobals()
  }
})

test('Unix decimal seconds preserve milliseconds in both directions without rounding sub-milliseconds', async () => {
  const convert = async (text: string, mode = 'seconds') =>
    (await foundation('unix-timestamp', { files: [], options: { text, mode } }, noop)).text!
  for (const ms of [1001, -1001, 1075593600001, 2180131200002, -2208988800001]) {
    const iso = new Date(ms).toISOString()
    expect(await convert(await convert(iso, 'iso'))).toBe(iso)
    expect(await convert(String(ms), 'milliseconds')).toBe(iso)
  }
  expect(await convert('1.001e0')).toBe('1970-01-01T00:00:01.001Z')
  expect(await convert('-.00199')).toBe('1969-12-31T23:59:59.999Z')
  expect(await convert('1.00099')).toBe('1970-01-01T00:00:01.000Z')
})

test('JSON export protects literal Excel directives and competing delimiters in field names', async () => {
  for (const rows of [
    [{ 'sep=;': 'Hà Nội' }, { 'sep=;': 'Đà Nẵng' }],
    [{ 'Mã;Tỉnh': '01;Hà Nội' }],
    [{ 'Kế hoạch\t2026': 'X\tY' }],
    [{ Mã: '002', 'Địa; điểm': 'Huế', 'Ghi\tchú': 'A;B', 'đơn "vị"': 'X' }],
  ]) {
    const text = JSON.stringify(rows)
    const csv = await dev('json-to-csv', { files: [], options: { text } }, noop)
    const out = await dev('csv-to-json', { files: [], options: { text: csv.text!, delimiter: 'auto' } }, noop)
    expect(JSON.parse(out.text!)).toEqual(rows)
  }
})
