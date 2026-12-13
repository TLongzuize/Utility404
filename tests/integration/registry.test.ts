import { expect, test } from 'vitest'
import { activeCategories, findTools, tools, toolsById } from '../../src/tools/registry'
import { loadProcessor } from '../../src/engine/packs'

test('registered tools have unique routes, metadata and loadable engines', async () => {
  expect(tools.length).toBe(toolsById.size)
  expect([...new Set(tools.map((tool) => tool.version))]).toEqual(['1.1.0'])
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
