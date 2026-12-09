import { expect, test } from 'vitest'
import { loadProcessor } from '../../src/engine/packs'
import { executeWorkflow, inspect, parseWorkflow, workflow, workflowPresets } from '../../src/engine/workflow'

test('presets are valid and incompatible kinds and formats are rejected', () => {
  for (const preset of workflowPresets) {
    expect(parseWorkflow(preset)).toEqual(preset)
    expect(inspect(preset)).toBe('')
  }
  expect(inspect(workflow('Incompatible', [
    { tool: 'zip-create', options: {} },
    { tool: 'audio-normalize', options: {} },
  ]))).toContain('cannot accept')
  expect(inspect(workflow('Different payload kinds', [
    { tool: 'json-formatter', options: {} },
    { tool: 'image-to-pdf', options: {} },
  ]))).toContain('cannot accept')
})
test('import rejects unregistered, sensitive and malformed instructions', () => {
  expect(() => parseWorkflow(workflow('Unsupported', [{ tool: 'file-decrypt', options: {} }]))).toThrow('unsupported tool')
  expect(() => parseWorkflow({ ...workflow(), command: 'unknown' })).toThrow('unsupported property')
  expect(() => parseWorkflow(workflow('Invalid setting', [{ tool: 'image-compress', options: { format: 'tiff' } }]))).toThrow('supported value')
  expect(() => parseWorkflow(workflow('Unexpected option', [{ tool: 'image-compress', options: { missing: 'plain text' } }]))).toThrow('unsupported property')
})
test('JSON formatting can be chained into CSV conversion', async () => {
  const definition = workflowPresets.find(item => item.name === 'Format JSON and export CSV')!
  const result = await executeWorkflow(definition, { kind: 'text', text: '[{"name":"image","working":true}]' }, new AbortController().signal,
    () => {}, async (tool, job, signal, report) => (await loadProcessor(tool.engine))(tool.id, job, report, signal))
  expect(result).toEqual({ kind: 'text', text: 'name,working\r\nimage,true' })
})
test('abort stops the next step and returns no partial result', async () => {
  const guard = new AbortController()
  let called = 0
  const definition = workflowPresets.find(item => item.name === 'Format JSON and export CSV')!
  await expect(executeWorkflow(definition, { kind: 'text', text: '[]' }, guard.signal, () => {}, async () => {
    called++
    guard.abort()
    return { text: '[]' }
  })).rejects.toMatchObject({ name: 'AbortError' })
  expect(called).toBe(1)
})
