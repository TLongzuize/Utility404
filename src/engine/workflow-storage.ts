import { toolsById } from '../tools/registry'
import type { Workflow } from './workflow'

export const workflowStorageKey = 'utility404.workflows'

export function readWorkflowStorage(): unknown[] {
  const value: unknown = JSON.parse(localStorage.getItem(workflowStorageKey) ?? '[]')
  return Array.isArray(value) ? value : []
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

async function changeSavedWorkflows(change: () => void) {
  // Serialize the read and write with other tabs on browsers that support Web Locks.
  if (navigator.locks) await navigator.locks.request(workflowStorageKey, change)
  else change()
}

export function updateSavedWorkflow(name: string, definition?: Workflow) {
  return changeSavedWorkflows(() => {
    const next = readWorkflowStorage().filter(
      (entry) => !(entry && typeof entry === 'object' && 'name' in entry && entry.name === name),
    )
    if (definition) next.push(definition)
    localStorage.setItem(workflowStorageKey, JSON.stringify(next))
  })
}

export function clearSavedWorkflows() {
  return changeSavedWorkflows(() => localStorage.removeItem(workflowStorageKey))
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
