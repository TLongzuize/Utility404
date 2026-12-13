import type { Job, JobResult, Report, Tool, WorkerRequest, WorkerResponse } from './types'
import { validateJob } from './validation'
import { UserError } from './messages'
import { checkMemory, estimateJobMemory } from './memory'

export async function runTool(tool: Tool, job: Job, signal: AbortSignal, report: Report): Promise<JobResult> {
  validateJob(tool, job)
  signal.throwIfAborted()
  checkMemory(estimateJobMemory(tool, job))
  if (tool.engine === 'video') {
    const { process } = await import('../tools/video')
    return process(tool.id, job, report, signal)
  }
  if (tool.engine === 'audio') {
    const { prepareAudio } = await import('./native-audio')
    job = await prepareAudio(job, signal)
    signal.throwIfAborted()
  }
  if (typeof Worker === 'undefined')
    throw new Error(
      'This browser does not support the required web worker. Try a modern version of Safari, Chrome, Edge, or Firefox.',
    )
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./processor.worker.ts', import.meta.url), { type: 'module' })
    let timeout: ReturnType<typeof setTimeout> | undefined
    const clean = () => {
      clearTimeout(timeout)
      worker.terminate()
      signal.removeEventListener('abort', abort)
    }
    const abort = () => {
      clean()
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.kind === 'progress') {
        report(data.completed, data.total)
        return
      }
      clean()
      if (data.kind === 'result') resolve(data.result)
      else reject(new UserError(data.detail))
    }
    worker.onerror = () => {
      clean()
      reject(
        new Error(
          'The processing engine stopped. Try fewer or smaller files. You can also reopen the tool to release this tab’s resources.',
        ),
      )
    }
    worker.onmessageerror = () => {
      clean()
      reject(new Error('The browser could not read the processing result.'))
    }
    if (tool.id === 'regex-test')
      timeout = setTimeout(() => {
        clean()
        reject(new Error('This regular expression took too long. Try a simpler pattern or a smaller input.'))
      }, 20_000)
    try {
      const transfer = job.audio?.flatMap((input) => input?.tracks.map((track) => track.buffer) ?? []) ?? []
      worker.postMessage({ id: tool.id, pack: tool.engine, job } satisfies WorkerRequest, transfer)
    } catch (error) {
      clean()
      reject(error)
    }
  })
}
