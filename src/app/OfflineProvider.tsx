import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { requestCache, type CacheStatus } from './offline-cache'

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type OfflineInfo = {
  supported: boolean; ready: boolean; update: boolean; installed: boolean; install?: () => Promise<void>;
  applyUpdate: () => void; checkUpdate: () => Promise<void>;
  status?: CacheStatus; setStatus: (value: CacheStatus | undefined) => void;
}

const workerEnabled = import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext
const Context = createContext<OfflineInfo | null>(null)

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const [ready, setReady] = useState(workerEnabled && !!navigator.serviceWorker.controller)
  const [status, setStatus] = useState<CacheStatus>()
  const [waiting, setWaiting] = useState<ServiceWorker>()
  const [prompt, setPrompt] = useState<InstallPrompt>()
  const [installed, setInstalled] = useState(matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    if (!workerEnabled) return
    let open = true
    let current: ServiceWorkerRegistration | undefined
    let sequence = 0
    const refresh = () => {
      const revision = ++sequence
      if (!navigator.serviceWorker.controller) { setStatus(undefined); return }
      void requestCache('status').then(value => {
        if (open && revision === sequence) setStatus(value)
      }).catch(() => { if (open && revision === sequence) setStatus(undefined) })
    }
    const changed = () => {
      const controlling = !!navigator.serviceWorker.controller
      setReady(controlling)
      setWaiting(controlling ? current?.waiting ?? undefined : undefined)
      refresh()
    }
    const update = () => {
      const installing = current?.installing
      installing?.addEventListener('statechange', () => { if (open) changed() })
    }
    const installable = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt) }
    const wasInstalled = () => { setPrompt(undefined); setInstalled(true) }
    const cacheChanged = (event: MessageEvent) => { if (event.data?.type === 'cache-status-changed') refresh() }
    navigator.serviceWorker.addEventListener('controllerchange', changed)
    navigator.serviceWorker.addEventListener('message', cacheChanged)
    window.addEventListener('beforeinstallprompt', installable)
    window.addEventListener('appinstalled', wasInstalled)
    const url = new URL(`${import.meta.env.BASE_URL}sw.js`, document.baseURI)
    void navigator.serviceWorker.register(url, { updateViaCache: 'none' }).then(result => {
      if (!open) return
      current = result
      setRegistration(result)
      result.addEventListener('updatefound', update)
      update()
      changed()
    }).catch(() => {})
    return () => {
      open = false
      current?.removeEventListener('updatefound', update)
      navigator.serviceWorker.removeEventListener('controllerchange', changed)
      navigator.serviceWorker.removeEventListener('message', cacheChanged)
      window.removeEventListener('beforeinstallprompt', installable)
      window.removeEventListener('appinstalled', wasInstalled)
    }
  }, [])
  const install = prompt ? async () => {
    await prompt.prompt()
    const choice = await prompt.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setPrompt(undefined)
  } : undefined
  const applyUpdate = () => {
    const next = registration?.waiting
    if (!next) return
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    next.postMessage({ type: 'activate-update' })
  }
  const checkUpdate = async () => {
    if (registration) await registration.update()
  }
  return <Context.Provider value={{ supported: workerEnabled, ready, update: !!waiting, install, installed, applyUpdate, checkUpdate, status, setStatus }}>{children}</Context.Provider>
}

export function useOffline() {
  const offline = useContext(Context)
  if (!offline) throw new Error('OfflineProvider is missing.')
  return offline
}
