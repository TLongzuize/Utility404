import { expect, test } from 'vitest'
import { readFile } from 'node:fs/promises'
import { modules } from '../../src/builtins'
import { manifest } from '../../src/builtins/contracts'
import { process } from '../../src/builtins/modules'
import { toolsById } from '../../src/tools/registry'
import { initialOptions } from '../../src/engine/validation'
import { parseWorkflow, executeWorkflow, workflow } from '../../src/engine/workflow'
const run = async (id: string, options: Record<string, string>, files: File[] = []) =>
  (await process(id, { files, options }, () => {})).text!
const fixture = async (f: string) => new File([new Uint8Array(await readFile('tests/fixtures/' + f))], f)
test('module contract and asynchronous worker mapping', async () => {
  const mappings = import.meta.glob('../../src/builtins/*/processor.ts')
  expect(Object.keys(mappings).sort()).toEqual(
    modules.map((s) => '../../src/builtins/' + s.id + '/processor.ts').sort(),
  )
  for (const module of modules) {
    expect(toolsById.get(module.id)).toEqual(manifest(module))
    expect(() => manifest({ ...module, name: ['', ''] })).toThrow()
    expect(() => manifest({ ...module, id: '../bad' })).toThrow()
    expect(() =>
      manifest({
        ...module,
        fields: [
          { id: 'x', type: 'number', label: 'x' },
          { id: 'x', type: 'text', label: 'x' },
        ],
      }),
    ).toThrow()
  }
  await expect(run('unknown', {})).rejects.toThrow()
})
test('word frequency and URL slug preserve Vietnamese word boundaries', async () => {
  expect(await run('word-frequency', { text: 'Đức ĐỨC, Việt'.normalize('NFD') })).toBe('đức\t2\nviệt\t1')
  expect(await run('slug-maker', { text: 'Đường đến Đà Nẵng!' })).toBe('duong-den-da-nang')
  for (const id of ['word-frequency', 'slug-maker']) await expect(run(id, { text: '...' })).rejects.toThrow()
  const w = parseWorkflow(workflow('slug', [{ tool: 'slug-maker', options: {} }]))
  const result = await executeWorkflow(
    w,
    { kind: 'text', text: 'Tiếng Việt' },
    new AbortController().signal,
    undefined,
    async (tool, job, signal, report) => process(tool.id, job, report, signal),
  )
  expect(result).toMatchObject({ text: 'tieng-viet' })
})
test('JSON Pointer escapes ~ and / and preserves empty containers', async () => {
  expect(JSON.parse(await run('json-paths', { text: '{"a/b":[{},{"~":0}]}' }))).toEqual([
    '/a~1b/0',
    '/a~1b/1/~0',
  ])
  await expect(run('json-paths', { text: '{' })).rejects.toThrow()
})
test('statistics and loan estimates include edge cases', async () => {
  expect(JSON.parse(await run('descriptive-stats', { text: '-2, 0, 2, 4' }))).toEqual({
    count: 4,
    min: -2,
    max: 4,
    range: 6,
    mean: 1,
    median: 1,
    populationDeviation: Math.sqrt(5),
  })
  for (const text of ['', '1,,2', '1e309', 'no'])
    await expect(run('descriptive-stats', { text })).rejects.toThrow()
  const defaults = initialOptions(toolsById.get('loan-payment')!.fields)
  expect(JSON.parse(await run('loan-payment', defaults)).monthly).toBeCloseTo(365.06, 2)
  expect(JSON.parse(await run('loan-payment', { ...defaults, rate: '0', months: '12' }))).toEqual({
    monthly: 1000,
    total: 12000,
    interest: 0,
  })
  await expect(run('loan-payment', { ...defaults, months: '-1' })).rejects.toThrow()
})
test('document readers recover paragraphs, links and geometry, reject invalid files', async () => {
  expect(await run('docx-text', {}, [await fixture('paragraph.docx')])).toBe('Nguyễn Đức & Alice\nSecond')
  expect(JSON.parse(await run('pdf-inspect', {}, [await fixture('chromium-tagged.pdf')]))[0]).toMatchObject({
    rotation: 0,
    annotations: 1,
    media: { width: 612, height: 792 },
  })
  for (const id of ['docx-text', 'pdf-inspect'])
    await expect(run(id, {}, [new File(['bad'], 'bad')])).rejects.toThrow()
})
test('document read steps change payload kind explicitly, batch output stays ordered', async () => {
  const doc = await fixture('paragraph.docx')
  const output = await executeWorkflow(
    workflow('read', [
      { tool: 'docx-text', options: {} },
      { tool: 'word-frequency', options: {} },
    ]),
    { kind: 'files', files: [doc, doc] },
    new AbortController().signal,
    undefined,
    async (tool, job, signal, report) => process(tool.id, job, report, signal),
  )
  expect(output).toEqual({ kind: 'text', text: 'nguyễn\t2\nđức\t2\nalice\t2\nsecond\t2' })
  expect(() =>
    parseWorkflow(workflow('cannot grant', [{ tool: 'forge404.clean-list', options: {} }])),
  ).toThrow('unsupported')
})
