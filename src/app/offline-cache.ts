import { UserError, type UserMessage } from '../engine/messages'

export type CacheStatus = {
  shell: boolean
  prepared?: string[]
  runtime: number
  packs: { id: string; count: number; bytes: number; installed: boolean }[]
}
type Reply =
  | { type: 'progress'; done: number; total: number }
  | { type: 'status'; value: CacheStatus }
  | { type: 'error'; detail?: UserMessage; message?: string }

export async function requestCache(
  type: 'status' | 'repair-shell' | 'clear-tools' | 'install-pack' | 'remove-pack' | 'prepare-engine',
  id?: string,
  progress?: (done: number, total: number) => void,
): Promise<CacheStatus> {
  const worker = navigator.serviceWorker.controller
  if (!worker) throw new Error('The offline service worker is still starting.')
  const channel = new MessageChannel()
  return new Promise((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>
    const close = () => {
      clearTimeout(timeout)
      channel.port1.close()
    }
    const restart = () => {
      clearTimeout(timeout)
      timeout = setTimeout(
        () => {
          close()
          reject(new Error('The offline cache did not respond. Try again.'))
        },
        type === 'status' ? 5000 : type === 'repair-shell' ? 15_000 : 60_000,
      )
    }
    restart()
    channel.port1.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') {
        progress?.(data.done, data.total)
        restart()
        return
      }
      close()
      if (data.type === 'status') resolve(data.value)
      else reject(new UserError(data.detail ?? { key: data.message ?? 'Offline cache operation failed.' }))
    }
    try {
      worker.postMessage({ type, id }, [channel.port2])
    } catch (error) {
      close()
      reject(error)
    }
  })
}
