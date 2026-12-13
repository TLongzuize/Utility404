import { useEffect } from 'react'
import type { Tool } from '../engine/types'
import { extraEngine } from '../tools/extra-engine'
import { requestCache } from './offline-cache'
import { useOffline } from './OfflineProvider'
export function useToolOffline(tool: Tool, language?: string) {
  const offline = useOffline()
  const engine = tool.engine === 'extras' ? extraEngine(tool.id) : tool.engine
  useEffect(() => {
    if (!offline.ready || engine === 'foundation') return
    const prepare = () => {
      if (
        navigator.onLine &&
        !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      ) {
        void requestCache('prepare-engine', engine).catch(() => {
          /* Running the tool can still load assets on demand. */
        })
      }
    }
    const timer = setTimeout(prepare, 350)
    window.addEventListener('online', prepare)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', prepare)
    }
  }, [engine, offline.ready])
  // A cached entry point alone cannot guarantee availability of dynamic imports.
  const selfContained =
    ['audio', 'video', 'calculators', 'text-extras'].includes(engine) ||
    (engine === 'image' && tool.id !== 'image-metadata') ||
    (engine === 'pdf' &&
      !['preview-pdf', 'pdf-to-text', 'pdf-to-image', 'pdf-watermark', 'pdf-fill-form'].includes(tool.id))
  const installed = (id: string) => offline.status?.packs.some((pack) => pack.id === id && pack.installed)
  const ocrReady =
    (tool.id === 'image-ocr' || (tool.id === 'pdf-ocr' && installed('pdf'))) &&
    !!language &&
    language.split('+').every((code) => installed('ocr-' + code))
  const packReady = offline.status?.packs.some(
    (pack) => pack.installed && (pack.id === 'all' || (pack.id === 'pdf' && tool.engine === 'pdf')),
  )
  return (
    offline.status?.shell &&
    (tool.engine === 'foundation' ||
      packReady ||
      ocrReady ||
      (selfContained && offline.status.prepared?.includes(engine)))
  )
}
