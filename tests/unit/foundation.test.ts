import { describe, expect, test } from 'vitest'
import { initialOptions, safeName } from '../../src/engine/validation'
import { process } from '../../src/tools/foundation'
import { foundationTools } from '../../src/tools/manifests'

const run = (id: string, options: Record<string, string>) => process(id, { options, files: [] }, () => {})
const examples = [
  [
    'json-formatter',
    { text: '{"huge":9007199254740993,"unicode":"é","empty":[]}', indent: '2' },
    '{\n  "huge": 9007199254740993,\n  "unicode": "é",\n  "empty": []\n}',
  ],
  ['json-minifier', { text: '{ "x": -0, "x": 1e700 }' }, '{"x":-0,"x":1e700}'],
  ['json-validator', { text: '[null,true,42]' }, 'Valid JSON.'],
  ['base64', { text: '你好👋', mode: 'encode' }, '5L2g5aW98J+Riw=='],
  ['base64', { text: '5L2g5aW98J+Riw==', mode: 'decode' }, '你好👋'],
  ['url-encoder', { text: '%C3%A9+%2B', mode: 'decode' }, 'é++'],
  ['unix-timestamp', { text: '0', mode: 'seconds' }, '1970-01-01T00:00:00.000Z'],
  ['case-converter', { text: 'hELLO wORLD', mode: 'title' }, 'Hello World'],
  ['line-dedupe', { text: 'a\r\nA\r\nb', ignore: 'true' }, 'a\nb'],
  ['sort-lines', { text: '10\n2\n1', mode: 'natural' }, '1\n2\n10'],
  ['find-replace', { text: 'aba', find: 'a', replace: '$&' }, '$&b$&'],
  ['text-cleaner', { text: 'a\r\n\t\r\nb', mode: 'blank' }, 'a\nb'],
  ['line-numbering', { text: 'a\nb', start: '0', separator: ':' }, '0:a\n1:b'],
  ['unicode-inspector', { text: '😀' }, 'U+1F600\t"😀"\tF0 9F 98 80'],
] as const

describe('foundation processors', () => {
  test.each(examples)('%s produces exact output', async (id, options, expected) => {
    expect((await run(id, options)).text).toBe(expected)
  })
  test('counts Unicode graphemes', async () => {
    expect((await run('word-counter', { text: 'cafe\u0301 😀' })).facts).toContainEqual(['Characters', '6'])
  })
  test('generates RFC 9562 version 4 UUIDs', async () => {
    const ids = (await run('uuid-generator', { count: '8' })).text?.split('\n') ?? []
    expect(new Set(ids).size).toBe(8)
    ids.forEach((id) =>
      expect(id).toMatch(/^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/),
    )
  })
  test('rejects malformed JSON, encoding and calendar dates', () => {
    expect(() => run('json-validator', { text: '[' })).toThrow()
    expect(() => run('base64', { text: '/w==', mode: 'decode' })).toThrow('UTF-8')
    expect(() => run('unix-timestamp', { text: '2024-02-30T01:00Z', mode: 'iso' })).toThrow('calendar')
    expect(() => run('find-replace', { text: 'abc' })).toThrow('Enter text')
  })
  test('protects output filenames', () => {
    expect(safeName('../foo/bar:txt\0')).toBe('_foo_bar_txt_')
    expect(safeName('..')).toBe('output')
  })
  test.each(foundationTools)('$name has runnable default or sample options', async (tool) => {
    const result = await run(tool.id, { ...initialOptions(tool.fields), ...tool.sample })
    expect(typeof result.text).toBe('string')
  })
})
