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
