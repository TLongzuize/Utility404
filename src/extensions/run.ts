import type { Bundle } from '../../sdk'
import { checkMemory } from '../engine/memory'
import { approved } from './store'
export async function execute(bundle: Bundle, input: string, signal: AbortSignal) {
  if (input.length > 1048576) throw Error('plugin.large')
  checkMemory(input.length * 24 + 4 * 1024 ** 2)
  const active = await approved(bundle)
  signal.throwIfAborted()
  const text = await new Promise<string>((resolve, reject) => {
    const worker = new Worker(new URL('./extension.worker.ts', import.meta.url), { type: 'module' })
    const terminate = () => {
      worker.terminate()
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
    }
    const failed = () => {
      terminate()
      reject(Error('plugin.failed'))
    }
    const abort = () => {
      terminate()
      reject(signal.reason)
    }
    const timeout = setTimeout(failed, 5000)
    signal.addEventListener('abort', abort, { once: true })
    worker.onerror = worker.onmessageerror = failed
    worker.onmessage = ({ data }) => {
      terminate()
      if (typeof data?.text === 'string' && data.text.length <= 1048576) resolve(data.text)
      else reject(Error(typeof data?.error === 'string' ? data.error : 'plugin.failed'))
    }
    try {
      worker.postMessage({ raw: JSON.stringify(active), input })
    } catch {
      failed()
    }
  })
  await approved(bundle)
  signal.throwIfAborted()
  return text
}
