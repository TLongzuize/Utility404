import { commitLocal } from './local-commit'
import { UserError, userError } from './messages'
import { toolsById } from '../tools/registry'
import { parseWorkflow, type Workflow } from './workflow'

export const workflowStorageKey = 'utility404.workflows'

export function readWorkflowStorage(): unknown[] {
  // Only a missing key denotes a new collection. Never erase an unreadable
  // store or a future schema by interpreting it as an empty array.
  try {
    const value: unknown = JSON.parse(localStorage.getItem(workflowStorageKey) ?? '[]')
    if (Array.isArray(value)) return value
  } catch {
    // Keep malformed JSON and denied reads intact for manual recovery.
  }
  throw userError('workflow.unreadable')
}

export function subscribeToWorkflows(refresh: () => void) {
  const changed = (event: StorageEvent) => {
    if (event.storageArea === localStorage && (event.key === workflowStorageKey || event.key === null))
      refresh()
  }
  window.addEventListener('storage', changed)
  refresh()
  return () => window.removeEventListener('storage', changed)
}

async function commitWorkflow(change: () => void, reset = false) {
  const write = async () => {
    if (!(await commitLocal(workflowStorageKey, change, reset))) throw userError('workflow.changed')
  }
  try {
    if (typeof indexedDB === 'undefined' && navigator.locks) {
      await navigator.locks.request(workflowStorageKey, { ifAvailable: true }, async (lock) => {
        if (!lock) throw userError('workflow.changed')
        await write()
      })
    } else await write()
  } catch (error) {
    if (error instanceof UserError) throw error
    throw userError('workflow.writeFailed')
  }
}

// A refreshed library must not silently rebase an open draft or an earlier
// delete confirmation. Compare only the named item inside the writer slot.
export function updateSavedWorkflow(name: string, definition?: Workflow, expected?: Workflow) {
  return commitWorkflow(() => {
    const records = readWorkflowStorage()
    const matches = records.filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        'name' in entry &&
        typeof entry.name === 'string' &&
        entry.name.trim() === name,
    )
    if (matches.length !== (expected ? 1 : 0)) throw userError('workflow.conflict')
    if (expected) {
      let current: Workflow
      try {
        current = parseWorkflow(matches[0])
      } catch {
        throw userError('workflow.conflict')
      }
      if (JSON.stringify(current) !== JSON.stringify(expected)) throw userError('workflow.conflict')
    }
    const next = matches.length ? records.filter((item) => item !== matches[0]) : records
    if (definition) next.push(definition)
    localStorage.setItem(workflowStorageKey, JSON.stringify(next))
  })
}

export function clearSavedWorkflows() {
  return commitWorkflow(() => localStorage.removeItem(workflowStorageKey), true)
}

export function workflowStorageSummary() {
  try {
    const stored = readWorkflowStorage()
    let textOptions = 0
    let textWorkflows = 0
    for (const entry of stored) {
      if (typeof entry !== 'object' || entry === null || !('steps' in entry) || !Array.isArray(entry.steps))
        continue
      let count = 0
      for (const step of entry.steps) {
        if (typeof step?.tool !== 'string' || typeof step.options !== 'object' || !step.options) continue
        const fields = toolsById.get(step.tool)?.fields ?? []
        count += fields.filter(
          (field) =>
            (field.type === 'text' || field.type === 'textarea' || field.type === 'password') &&
            Object.hasOwn(step.options, field.id) &&
            typeof step.options[field.id] === 'string' &&
            step.options[field.id].trim(),
        ).length
      }
      textOptions += count
      if (count) textWorkflows++
    }
    return {
      workflows: stored.length,
      textWorkflows,
      textOptions,
      exists: localStorage.getItem(workflowStorageKey) !== null,
    }
  } catch {
    return { workflows: 0, textWorkflows: 0, textOptions: 0, exists: true, unreadable: true }
  }
}
