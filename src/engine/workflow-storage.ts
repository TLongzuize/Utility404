import { toolsById } from '../tools/registry'

export const workflowStorageKey = 'utility404.workflows'

export function readWorkflowStorage(): unknown[] {
  const value: unknown = JSON.parse(localStorage.getItem(workflowStorageKey) ?? '[]')
  return Array.isArray(value) ? value : []
}

export function workflowStorageSummary() {
  try {
    const stored = readWorkflowStorage()
    let textOptions = 0
    let textWorkflows = 0
    for (const entry of stored) {
      if (typeof entry !== 'object' || entry === null || !('steps' in entry) || !Array.isArray(entry.steps)) continue
      let count = 0
      for (const step of entry.steps) {
        if (typeof step?.tool !== 'string' || typeof step.options !== 'object' || !step.options) continue
        const fields = toolsById.get(step.tool)?.fields ?? []
        count += fields.filter(field => (field.type === 'text' || field.type === 'textarea' || field.type === 'password') &&
          Object.hasOwn(step.options, field.id) && typeof step.options[field.id] === 'string' && step.options[field.id].trim()).length
      }
      textOptions += count
      if (count) textWorkflows++
    }
    return { workflows: stored.length, textWorkflows, textOptions, exists: localStorage.getItem(workflowStorageKey) !== null }
  } catch {
    return { workflows: 0, textWorkflows: 0, textOptions: 0, exists: true, unreadable: true }
  }
}
