import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { requestCache, type CacheStatus } from './offline-cache'

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type OfflineInfo = {
  supported: boolean; ready: boolean; update: boolean; installed: boolean; install?: () => Promise<void>;
  applyUpdate: () => Promise<void>; checkUpdate: () => Promise<void>;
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
    // Registration already checks at startup. Recheck after reconnecting
    // and on returning to a long-lived tab, without reloading an active job.
    let checkedAt = Date.now()
    const check = () => {
      if (!navigator.onLine || current?.waiting || current?.installing) return
      checkedAt = Date.now()
      if (!current) { register(); return }
      void current.update().catch(() => { /* A captive portal or offline host can reject an update. */ })
    }
    const resume = () => {
      if (!document.hidden && Date.now() - checkedAt >= 60 * 60 * 1000) check()
    }
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', resume)
    const installable = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt) }
    const wasInstalled = () => { setPrompt(undefined); setInstalled(true) }
    const cacheChanged = (event: MessageEvent) => { if (event.data?.type === 'cache-status-changed') refresh() }
    navigator.serviceWorker.addEventListener('controllerchange', changed)
    navigator.serviceWorker.addEventListener('message', cacheChanged)
    window.addEventListener('beforeinstallprompt', installable)
    window.addEventListener('appinstalled', wasInstalled)
    const url = new URL(`${import.meta.env.BASE_URL}sw.js`, document.baseURI)
    let registering = false
    function register() {
      if (registering) return
      registering = true
      void navigator.serviceWorker.register(url, { updateViaCache: 'none' }).then(result => {
        if (!open) return
        current = result
        setRegistration(result)
        result.addEventListener('updatefound', update)
        update()
        changed()
      }).catch(() => { /* Retry when the browser comes back online. */ })
        .finally(() => { registering = false })
    }
    register()
    return () => {
      open = false
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', resume)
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
  const applyUpdate = async () => {
    const next = registration?.waiting ?? waiting
    if (!next) throw new Error('Update unavailable.')
    // A browser may activate the worker without delivering controllerchange
    // to this tab. Confirm activation of the requested worker before reloading.
    await new Promise<void>((resolve, reject) => {
      function finish(success: boolean) {
        clearInterval(timer)
        navigator.serviceWorker.removeEventListener('controllerchange', confirm)
        next?.removeEventListener('statechange', confirm)
        if (success) resolve()
        else reject(new Error('Update activation failed.'))
      }
      function confirm() {
        if (next?.state === 'activated') finish(true)
        else if (next?.state === 'redundant') finish(false)
      }
      let attempts = 0
      const request = () => {
        confirm()
        if (next.state === 'installed' && attempts++ < 3) {
          try { next.postMessage({ type: 'activate-update' }) } catch { finish(false) }
        }
      }
      const started = Date.now()
      const timer = setInterval(() => {
        if (Date.now() - started >= 15_000) finish(next.state === 'activated')
        else request()
      }, 1000)
      next.addEventListener('statechange', confirm)
      navigator.serviceWorker.addEventListener('controllerchange', confirm)
      request()
    })
    window.location.reload()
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
