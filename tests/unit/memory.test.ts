import { expect, test } from 'vitest'
import { estimateJobMemory, memoryBudget, memoryIssue } from '../../src/engine/memory'

test('U404-016 known peak estimates check just below and above device-derived budget', () => {
  const budget = memoryBudget(0.25)
  expect(budget).toBe(32 * 1024 ** 2)
  const estimate = (bytes: number) =>
    estimateJobMemory(
      { id: 'file-base64', engine: 'files' },
      { files: [{ size: bytes } as File], options: {} },
    )
  expect(memoryIssue(estimate(Math.floor(budget / 5)), budget)).toBeUndefined()
  expect(memoryIssue(estimate(Math.ceil(budget / 5)), budget)?.values).toEqual({ limit: 32 })
  expect(
    memoryIssue(
      estimateJobMemory(
        { id: 'file-compare', engine: 'files' },
        { files: [{ size: 2 ** 40 } as File], options: {} },
      ),
      budget,
    ),
  ).toBeUndefined()
  expect(memoryBudget(8)).toBe(memoryBudget(32))
})
