import { expect, test } from 'vitest'
import { initialOptions } from '../../src/engine/validation'
import { process } from '../../src/tools/extras'
import { extraTools } from '../../src/tools/extra-manifests'

const invoke = (id: string, overrides: Record<string, string> = {}) => {
  const tool = extraTools.find((item) => item.id === id)!
  return process(
    id,
    { options: { ...initialOptions(tool.fields), ...tool.sample, ...overrides }, files: [] },
    () => {},
  )
}

test.each(extraTools.filter((tool) => !['qr-generator', 'qr-reader', 'jwt-inspector'].includes(tool.id)))(
  '$name processes its default/example input',
  async (tool) => {
    expect((await invoke(tool.id)).text).not.toBeUndefined()
  },
)
test('JSON tree preserves duplicate keys and numeric tokens', async () => {
  const result = await invoke('json-tree', { text: '{"number":9007199254740995,"number":-0}' })
  expect(result.tree).toEqual({
    type: 'object',
    children: [
      ['number', { value: '9007199254740995' }],
      ['number', { value: '-0' }],
    ],
  })
  expect(result.text).toContain('9007199254740995')
})
test('CSV handles quoting, duplicate headers and formula-like cells', async () => {
  expect(JSON.parse((await invoke('csv-to-json', { text: 'a,b\r\n"one,two","line\nbreak"' })).text!)).toEqual(
    [{ a: 'one,two', b: 'line\nbreak' }],
  )
  await expect(invoke('csv-to-json', { text: 'a,a\n1,2' })).rejects.toThrow('unique')
  expect((await invoke('json-to-csv', { text: '[{"name":"=1+2","count":-5}]' })).text).toContain(`"'=1+2",-5`)
})
test('YAML and XML validate malformed and unusual inputs', async () => {
  expect(
    JSON.parse((await invoke('yaml-convert', { text: 'local: true\ncount: 2', mode: 'toJson' })).text!),
  ).toEqual({ local: true, count: 2 })
  await expect(invoke('yaml-convert', { text: 'count: 9007199254740999', mode: 'toJson' })).rejects.toThrow(
    'Quote large',
  )
  await expect(invoke('xml-format', { text: '<a><b></a>' })).rejects.toThrow()
  expect((await invoke('xml-format', { text: '<p>Hello <b>world</b>!</p>', mode: 'format' })).text).toContain(
    'Hello <b>world</b>!',
  )
})
test('text transforms handle graphemes, byte pairs and unverified JWTs', async () => {
  expect((await invoke('text-reverse', { text: 'A👋🏽B' })).text).toBe('B👋🏽A')
  expect((await invoke('text-hex', { text: 'c3 a9', mode: 'decode' })).text).toBe('é')
  await expect(invoke('text-hex', { text: 'f', mode: 'decode' })).rejects.toThrow('complete')
  const jwt = await invoke('jwt-inspector', { text: 'eyJhbGciOiJub25lIn0.eyJhIjoxfQ.' })
  expect(jwt.facts).toContainEqual(['Signature', 'Unverified'])
  expect(JSON.parse(jwt.text!).payload).toEqual({ a: 1 })
  expect((await invoke('number-base', { text: '-ffffffffffffffff', from: '16', to: '10' })).text).toBe(
    '-18446744073709551615',
  )
})
test('design and calculator operations honor exact constants and calendar rules', async () => {
  expect((await invoke('color-converter', { color: 'hsl(120,100%,50%)' })).colors).toEqual(['#00ff00'])
  expect((await invoke('contrast-checker', { foreground: '#000', background: '#fff' })).facts).toContainEqual(
    ['Contrast ratio', '21.00:1'],
  )
  expect((await invoke('temperature', { value: '-40', from: '°F', to: '°C' })).text).toBe('-40 °C')
  expect((await invoke('data-storage')).text).toBe('1073.741824 MB')
  expect((await invoke('age-calculator', { start: '2000-02-29', end: '2026-02-28' })).facts).toEqual([
    ['Years', '26'],
    ['Months', '0'],
    ['Days', '0'],
  ])
  await expect(invoke('unit-converter', { from: 'm', to: 'lb' })).rejects.toThrow('same measurement group')
})

test('U404-002 CSV keeps numeric tokens, key order, Unicode, empty cells and formula protection', async () => {
  const input =
    '[{"2":9007199254740993,"1":0.123456789012345678901,"v":1e-400,"q":"-7.0","t":"đ, \\"x\\"","n":null},{"v":-0.1250,"q":"001","t":"first\\nsecond","-cell":"=1+2","1":10}]'
  const output = await invoke('json-to-csv', { text: input })
  expect(output.text).toBe(
    `1,2,v,q,t,n,"'-cell"\r\n0.123456789012345678901,9007199254740993,1e-400,"'-7.0","đ, ""x""",,\r\n10,,-0.1250,001,"first\nsecond",,"'=1+2"`,
  )
  await expect(invoke('json-to-csv', { text: '[{"unsupported":{"child":1}}]' })).rejects.toThrow('scalar')
})

test('R2-03 CSV quotes multiline text with and without text-field protection', async () => {
  const text = JSON.stringify([{ '\nleading LF': '\rleading CR', plain: 'first\nsecond' }])
  expect((await invoke('json-to-csv', { text })).text).toBe(
    `"'\nleading LF",plain\r\n"'\rleading CR","first\nsecond"`,
  )
  expect((await invoke('json-to-csv', { text, spreadsheet: 'false' })).text).toBe(
    `"\nleading LF",plain\r\n"\rleading CR","first\nsecond"`,
  )
})

test('U404-004 mean is correctly rounded even when large values cancel', async () => {
  for (const text of [
    '-10000000000000000 1 10000000000000000',
    '10000000000000000 -10000000000000000 1',
    '1 10000000000000000 -10000000000000000',
    '1 -10000000000000000 10000000000000000',
    '-10000000000000000 10000000000000000 1',
    '10000000000000000 1 -10000000000000000',
    `${-Number.MAX_VALUE} 1 ${Number.MAX_VALUE}`,
  ])
    expect((await invoke('average', { text })).facts).toContainEqual(['Mean', String(1 / 3)])
  expect((await invoke('average', { text: '1; 4, 7' })).facts).toContainEqual(['Mean', '4'])
  expect((await invoke('average', { text: `${Number.MAX_VALUE} ${Number.MAX_VALUE}` })).facts).toContainEqual(
    ['Median', String(Number.MAX_VALUE)],
  )
  expect((await invoke('average', { text: '0 0 1e-320 -1e-320' })).facts).toContainEqual(['Mean', '0'])
  expect((await invoke('average', { text: '5e-324 5e-324' })).facts).toContainEqual(['Mean', '5e-324'])
  await expect(invoke('average', { text: '5e-324 0' })).rejects.toThrow('too close to zero')
  await expect(invoke('average', { text: '1e-400' })).rejects.toThrow('too close to zero')
  await expect(invoke('average', { text: ' ' })).rejects.toThrow('at least one number')
  await expect(invoke('average', { text: 'NaN' })).rejects.toThrow('Enter a number')
})
