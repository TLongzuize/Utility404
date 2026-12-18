import { expect, test } from 'vitest'
import { activeCategories, findTools, tools, toolsById } from '../../src/tools/registry'
import { loadProcessor } from '../../src/engine/packs'

test('registered tools have unique routes, metadata and loadable engines', async () => {
  expect(tools.length).toBe(toolsById.size)
  expect(toolsById.get('video-frame')?.version).toBe('1.0.2')
  expect(toolsById.get('video-thumbnails')?.version).toBe('1.0.2')
  expect(toolsById.get('video-metadata')?.version).toBe('1.0.0')
  expect(toolsById.get('merge-pdf')?.version).toBe('1.1.0')
  expect(toolsById.get('pdf-fill-form')?.version).toBe('1.0.1')
  expect(toolsById.get('pdf-to-text')?.version).toBe('1.0.3')
  expect(toolsById.get('image-ocr')?.version).toBe('1.2.0')
  expect(toolsById.get('pdf-ocr')?.version).toBe('1.2.0')
  expect(toolsById.get('json-to-csv')?.version).toBe('1.0.2')
  expect(toolsById.get('csv-to-json')?.version).toBe('1.2.0')
  expect(toolsById.get('unix-timestamp')?.version).toBe('1.0.1')
  const packs = new Set(tools.map((tool) => tool.engine))
  for (const pack of packs) {
    const process =
      pack === 'video' ? (await import('../../src/tools/video')).process : await loadProcessor(pack)
    expect(typeof process).toBe('function')
  }
  for (const tool of tools) {
    expect(tool.id).toMatch(/^[a-z0-9-]+$/)
    expect(tool.inputFormats.length).toBeGreaterThan(0)
    expect(tool.outputFormats.length).toBeGreaterThan(0)
    expect(activeCategories).toContain(tool.category)
  }
  expect(findTools('pretty print').map((tool) => tool.id)).toContain('json-formatter')
  expect(findTools('pretty print', 'text')).toHaveLength(0)
})

import contracts from '../../catalog/contracts.json'
import lock from '../../catalog/versions.lock.json'
import { toolApi } from '../../src/builtins/contracts'
import { apiVersion } from '../../sdk'
import { stableVersion } from '../../src/tools/manifests'
import { workflowTools, workflow } from '../../src/engine/workflow'

test('reviewed versions are executable by the matching host API and workflow schema', () => {
  expect(Object.fromEntries(tools.map((t) => [t.id, t.version]))).toEqual(lock.versions)
  expect(toolApi).toBe(contracts.toolApi)
  expect(contracts.extensionApi).toBe(apiVersion)
  expect(workflow().version).toBe(contracts.workflowSchema)
  for (const t of workflowTools) expect(t.version).toMatch(/^1\./)
  for (const n of ['1.0', '', '01.0.0', '1.2.3-beta', '2.1.0.1', '1.0.999999999999999999', null, 1])
    expect(stableVersion(n)).toBe(false)
  expect(stableVersion('2.0.0')).toBe(true)
})

test('private download job initializes without becoming a public tool', async () => {
  expect(toolsById.has('package-outputs')).toBe(false)
  expect((await import('../../src/engine/export')).bundleFiles).toBeTypeOf('function')
})
