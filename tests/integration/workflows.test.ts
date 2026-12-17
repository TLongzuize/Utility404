import { expect, test } from 'vitest'
import { loadProcessor } from '../../src/engine/packs'
import {
  editStepOption,
  executeWorkflow,
  inspect,
  inspectWorkflow,
  parseWorkflow,
  workflow,
  workflowPresets,
} from '../../src/engine/workflow'

test('presets are valid and incompatible kinds and formats are rejected', () => {
  for (const preset of workflowPresets) {
    expect(parseWorkflow(preset)).toEqual(preset)
    expect(inspect(preset)).toBe('')
  }
  expect(
    inspect(
      workflow('Incompatible', [
        { tool: 'zip-create', options: {} },
        { tool: 'audio-normalize', options: {} },
      ]),
    ),
  ).toContain('cannot accept')
  expect(
    inspect(
      workflow('Different payload kinds', [
        { tool: 'json-formatter', options: {} },
        { tool: 'image-to-pdf', options: {} },
      ]),
    ),
  ).toContain('cannot accept')
})
test('import rejects unregistered, sensitive and malformed instructions', () => {
  expect(() => parseWorkflow(workflow('Unsupported', [{ tool: 'file-decrypt', options: {} }]))).toThrow(
    'unsupported tool',
  )
  expect(() => parseWorkflow({ ...workflow(), command: 'unknown' })).toThrow('unsupported property')
  expect(() =>
    parseWorkflow(workflow('Invalid setting', [{ tool: 'image-compress', options: { format: 'tiff' } }])),
  ).toThrow('supported value')
  expect(() =>
    parseWorkflow(
      workflow('Unexpected option', [{ tool: 'image-compress', options: { missing: 'plain text' } }]),
    ),
  ).toThrow('unsupported property')
})
test('JSON formatting can be chained into CSV conversion', async () => {
  const definition = workflowPresets.find((item) => item.name === 'Format JSON and export CSV')!
  const result = await executeWorkflow(
    definition,
    { kind: 'text', text: '[{"name":"image","working":true}]' },
    new AbortController().signal,
    () => {},
    async (tool, job, signal, report) => (await loadProcessor(tool.engine))(tool.id, job, report, signal),
  )
  expect(result).toEqual({ kind: 'text', text: 'name,working\r\nimage,true' })
})
test('abort stops the next step and returns no partial result', async () => {
  const guard = new AbortController()
  let called = 0
  const definition = workflowPresets.find((item) => item.name === 'Format JSON and export CSV')!
  await expect(
    executeWorkflow(
      definition,
      { kind: 'text', text: '[]' },
      guard.signal,
      () => {},
      async () => {
        called++
        guard.abort()
        return { text: '[]' }
      },
    ),
  ).rejects.toMatchObject({ name: 'AbortError' })
  expect(called).toBe(1)
})

test('U404-003 workflow analysis handles single, per-input, explicit page fan-out and unknown counts', async () => {
  const merge = { tool: 'merge-pdf', options: {} }
  const files = {
    kind: 'files' as const,
    files: [new File(['x'], 'fixture.pdf', { type: 'application/pdf' })],
  }
  const guard = new AbortController()
  const known = workflow('Audit PDF', [{ tool: 'image-to-pdf', options: {} }, merge])
  expect(inspectWorkflow(known)).toMatchObject({ kind: 'few', index: 1, required: 2, possible: 1 })
  expect(
    inspectWorkflow(workflow('Selected', [{ tool: 'split-pdf', options: { pages: '1' } }, merge]), 1),
  ).toMatchObject({ index: 1 })
  expect(
    inspectWorkflow(workflow('Selected', [{ tool: 'split-pdf', options: { pages: '1-2' } }, merge]), 1),
  ).toBeUndefined()
  expect(
    inspectWorkflow(workflow('Selected', [{ tool: 'rotate-pdf', options: {} }, merge]), 2),
  ).toBeUndefined()
  expect(inspectWorkflow(workflow('Missing', [merge]), 0)).toMatchObject({
    kind: 'few',
    index: 0,
    possible: 0,
  })
  const dynamic = workflow('Unknown', [{ tool: 'split-pdf', options: {} }, merge])
  expect(inspectWorkflow(dynamic, 1)).toBeUndefined()
  const calls: string[] = []
  await expect(
    executeWorkflow(
      dynamic,
      files,
      guard.signal,
      () => {},
      async (tool) => {
        calls.push(tool.id)
        return { files: files.files }
      },
    ),
  ).rejects.toThrow('Step 2 (Merge PDF) needs at least 2 files')
  expect(calls).toEqual(['split-pdf'])
})

test('PNG switching discards only invalid hidden draft quality and still validates imports', () => {
  const draft = { tool: 'image-resize', options: { format: 'jpeg', quality: '', width: '256' } }
  const changed = editStepOption(draft, 'format', 'png')
  expect(changed.options).toEqual({ format: 'png', width: '256' })
  expect(draft.options.format).toBe('jpeg')
  expect(parseWorkflow(workflow('PNG', [changed])).steps).toEqual([changed])
  const invalid = { ...changed, options: { ...changed.options, quality: '101' } }
  expect(() => parseWorkflow(workflow('Invalid', [invalid]))).toThrow('quality')
})

test('a warning on an earlier scan survives later batches and text steps', async () => {
  const plan = workflowPresets.find((preset) => preset.name === 'Read scans and count words')!
  const files = ['mờ.png', 'rõ.png'].map((name) => new File(['scan'], name, { type: 'image/png' }))
  const result = await executeWorkflow(
    plan,
    { kind: 'files', files },
    new AbortController().signal,
    () => {},
    async (tool, job) => {
      if (tool.id === 'word-frequency') return { text: 'ran\t2' }
      return { text: 'ran', warning: job.files[0] === files[0] ? { key: 'ocr.lowConfidence' } : undefined }
    },
  )
  expect(result).toEqual({ kind: 'text', text: 'ran\t2', warning: { key: 'ocr.lowConfidence' } })
})
