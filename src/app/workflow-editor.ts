import type { Workflow } from '../engine/workflow'
/** Zero duplicates a step as an independent editable draft. */
export function editOrder(current: Workflow, index: number, delta: number): Workflow {
  const steps = [...current.steps]
  const next = index + delta
  if (!steps[index] || !steps[next]) return current
  if (!delta) steps.splice(index + 1, 0, { ...steps[index], options: { ...steps[index].options } })
  else [steps[index], steps[next]] = [steps[next], steps[index]]
  return { ...current, steps }
}
