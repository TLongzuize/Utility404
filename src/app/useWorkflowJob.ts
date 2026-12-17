import { useEffect, useRef, useState } from 'react'
import { download } from '../components/download'
import { bundleFiles } from '../engine/export'
import { messageDetail, type UserMessage } from '../engine/messages'
import { safeName } from '../engine/validation'
import {
  executeWorkflow,
  type Workflow,
  type WorkflowInput,
  type WorkflowOutput,
  type WorkflowProgress,
} from '../engine/workflow'

type Task =
  | { kind: 'run'; definition: Workflow; input: WorkflowInput }
  | { kind: 'export'; files: File[]; name: string }

export function useWorkflowJob(toast: (message: string) => void) {
  const [result, setResult] = useState<WorkflowOutput>()
  const [error, setError] = useState<UserMessage>()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<WorkflowProgress>()
  const active = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      const job = active.current
      active.current = null
      job?.abort()
    },
    [],
  )

  const start = async (task: Task) => {
    if (active.current) return
    const job = new AbortController()
    active.current = job
    setBusy(true)
    setError(undefined)
    setProgress(undefined)
    try {
      if (task.kind === 'run') {
        setResult(undefined)
        const output = await executeWorkflow(task.definition, task.input, job.signal, (value) => {
          if (active.current === job && !job.signal.aborted) setProgress(value)
        })
        job.signal.throwIfAborted()
        setResult(output)
        toast('Workflow completed.')
      } else {
        const zip = await bundleFiles(task.files, job.signal)
        job.signal.throwIfAborted()
        download(zip, safeName(task.name) + '.zip')
      }
    } catch (failure) {
      if (active.current !== job) return
      if (!job.signal.aborted) setError(messageDetail(failure))
      else if (task.kind === 'run') toast('Workflow canceled.')
    } finally {
      if (active.current === job) {
        active.current = null
        setBusy(false)
      }
    }
  }
  return {
    result,
    setResult,
    error,
    setError,
    busy,
    progress,
    run: (definition: Workflow, input: WorkflowInput) => start({ kind: 'run', definition, input }),
    exportResults: (name: string) => {
      if (result?.kind === 'files') return start({ kind: 'export', files: result.files, name })
    },
    cancel: () => active.current?.abort(),
  }
}
