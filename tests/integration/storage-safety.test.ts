import { test, expect, vi, afterEach } from 'vitest'
import { updateSavedWorkflow, workflowStorageSummary } from '../../src/engine/workflow-storage'
import { workflow } from '../../src/engine/workflow'
afterEach(() => vi.unstubAllGlobals())
test('an unreadable workflow store is never replaced by a new save', async () => {
  const setItem = vi.fn()
  vi.stubGlobal('localStorage', { getItem: () => '{"unknown":{"old":"saved"}}', setItem })
  await expect(updateSavedWorkflow('next', workflow('next'))).rejects.toThrow()
  expect(setItem).not.toHaveBeenCalled()
  expect(workflowStorageSummary()).toMatchObject({ unreadable: true, exists: true })
})
test('a storage quota failure retains the previous saved definition', async () => {
  const old = JSON.stringify([workflow('old')])
  let stored = old
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      if (value.length > old.length) throw new DOMException('quota', 'QuotaExceededError')
      stored = value
    },
  })
  await expect(updateSavedWorkflow('next', workflow('next'))).rejects.toThrow()
  expect(stored).toBe(old)
})

test('stale edits and ambiguous records cannot replace a workflow of the same name', async () => {
  const first = workflow('Hồ sơ', [{ tool: 'json-minifier', options: {} }])
  const second = workflow('Hồ sơ', [{ tool: 'json-to-csv', options: {} }])
  for (const records of [[second], [], [first, first], [{ ...first, version: 2 }]]) {
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(records), setItem })
    await expect(updateSavedWorkflow(first.name, second, first)).rejects.toThrow('workflow.conflict')
    await expect(updateSavedWorkflow(first.name, undefined, first)).rejects.toThrow('workflow.conflict')
    expect(setItem).not.toHaveBeenCalled()
  }
})

test('a matching edit keeps other names and unknown schema versions untouched', async () => {
  const first = workflow('Old', [{ tool: 'json-minifier', options: {} }])
  const next = workflow('Old', [{ tool: 'json-to-csv', options: {} }])
  const other = { type: 'utility404-workflow', name: 'Khác', version: 2, custom: 'kept' }
  let raw = JSON.stringify([first, other])
  vi.stubGlobal('localStorage', {
    getItem: () => raw,
    setItem: (_key: string, value: string) => {
      raw = value
    },
  })
  await updateSavedWorkflow(first.name, next, first)
  expect(JSON.parse(raw)).toEqual([other, next])
  await updateSavedWorkflow(next.name, undefined, next)
  expect(JSON.parse(raw)).toEqual([other])
})
