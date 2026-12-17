/// <reference lib="webworker" />
import { loadProcessor } from './packs'
import type { WorkerRequest, WorkerResponse } from './types'
import { processorError } from './messages'

const scope = self as DedicatedWorkerGlobalScope
scope.onmessage = async ({ data }: MessageEvent<WorkerRequest>) => {
  const send = (response: WorkerResponse) => scope.postMessage(response)
  try {
    const run = await loadProcessor(data.pack)
    const result = await run(data.id, data.job, (completed, total) =>
      send({ kind: 'progress', completed, total }),
    )
    send({ kind: 'result', result })
  } catch (error) {
    send({ kind: 'error', detail: processorError(data.id, error) })
  }
}
