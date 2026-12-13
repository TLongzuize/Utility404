import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { requestCache, type CacheStatus } from './offline-cache'

type InstallPrompt = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
type OfflineIssue = 'denied' | 'failed' | 'slow' | 'unconfirmed'
type OfflineInfo = {
  issue?: OfflineIssue
  retry: () => void
  supported: boolean
  ready: boolean
  update: boolean
  installed: boolean
  install?: () => Promise<void>
  applyUpdate: () => Promise<void>
  checkUpdate: () => Promise<void>
  status?: CacheStatus
  setStatus: (value: CacheStatus | undefined) => void
}

const workerEnabled = import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext

// Sandboxed tabs can expose the property but throw when it is read.
function workerContainer() {
  try {
    if (workerEnabled) {
      const container = navigator.serviceWorker
      void container.controller
      return container
    }
  } catch {
    /* Keep online processing available if storage is restricted. */
  }
}
const Context = createContext<OfflineInfo | null>(null)

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>()
  const [ready, setReady] = useState(false)
  const [issue, setIssue] = useState<OfflineIssue>()
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<CacheStatus>()
  const [waiting, setWaiting] = useState<ServiceWorker>()
  const [prompt, setPrompt] = useState<InstallPrompt>()
  const [installed, setInstalled] = useState(matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    if (!workerEnabled) return
    const workers = workerContainer()
    if (!workers) {
      setIssue('denied')
      return
    }
    let open = true
    let current: ServiceWorkerRegistration | undefined
    let sequence = 0
    let deadline: ReturnType<typeof setTimeout> | undefined
    let observed: ServiceWorker | null = null
    let repair = attempt > 0
    const report = (problem?: OfflineIssue) => {
      clearTimeout(deadline)
      if (open) setIssue(problem)
    }
    const start = () => {
      report()
      deadline = setTimeout(() => report('slow'), 12_000)
    }
    const refresh = () => {
      const revision = ++sequence
      if (!workers.controller) {
        setStatus(undefined)
        return
      }
      void requestCache(repair ? 'repair-shell' : 'status')
        .then((value) => {
          if (open && revision === sequence) {
            setStatus(value)
            report(value.shell ? undefined : 'unconfirmed')
          }
        })
        .catch(() => {
          if (open && revision === sequence) {
            setStatus(undefined)
            report('unconfirmed')
          }
        })
      repair = false
    }
    const changed = () => {
      if (!open) return
      const controlling = !!workers.controller
      setReady(controlling)
      setWaiting(controlling ? (current?.waiting ?? undefined) : undefined)
      if (!controlling && observed?.state === 'redundant') report('failed')
      refresh()
    }
    const update = () => {
      observed?.removeEventListener('statechange', changed)
      observed = current?.installing ?? null
      observed?.addEventListener('statechange', changed)
    }
    const url = new URL(`${import.meta.env.BASE_URL}sw.js`, document.baseURI)
    let registering = false
    const register = async () => {
      if (registering) return
      registering = true
      if (!workers.controller) start()
      try {
        const result = await workers.register(url, { updateViaCache: 'none' })
        if (!open) return
        current = result
        setRegistration(result)
        result.addEventListener('updatefound', update)
        update()
        changed()
      } catch (error) {
        if (!workers.controller)
          report(error instanceof DOMException && error.name === 'SecurityError' ? 'denied' : 'failed')
      } finally {
        registering = false
      }
    }
    // A failed update check must not invalidate a working offline copy.
    let checkedAt = Date.now()
    const check = () => {
      if (!navigator.onLine || current?.waiting || current?.installing) return
      checkedAt = Date.now()
      if (!current || (!current.active && !workers.controller)) {
        current?.removeEventListener('updatefound', update)
        void register()
        return
      }
      if (workers.controller) refresh()
      void current.update().catch(() => {
        /* Retry on the next connection. */
      })
    }
    const resume = () => {
      if (!document.hidden && Date.now() - checkedAt >= 60 * 60 * 1000) check()
    }
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', resume)
    const installable = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    const wasInstalled = () => {
      setPrompt(undefined)
      setInstalled(true)
    }
    const cacheChanged = (event: MessageEvent) => {
      if (event.data?.type === 'cache-status-changed') refresh()
    }
    workers.addEventListener('controllerchange', changed)
    workers.addEventListener('message', cacheChanged)
    window.addEventListener('beforeinstallprompt', installable)
    window.addEventListener('appinstalled', wasInstalled)
    if (workers.controller) changed()
    void register()
    return () => {
      open = false
      clearTimeout(deadline)
      observed?.removeEventListener('statechange', changed)
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', resume)
      current?.removeEventListener('updatefound', update)
      workers.removeEventListener('controllerchange', changed)
      workers.removeEventListener('message', cacheChanged)
      window.removeEventListener('beforeinstallprompt', installable)
      window.removeEventListener('appinstalled', wasInstalled)
    }
  }, [attempt])
  const install = prompt
    ? async () => {
        await prompt.prompt()
        const choice = await prompt.userChoice
        if (choice.outcome === 'accepted') setInstalled(true)
        setPrompt(undefined)
      }
    : undefined
  const applyUpdate = async () => {
    const workers = workerContainer()
    const next = registration?.waiting ?? waiting
    if (!next || !workers) throw new Error('Update unavailable.')
    // A browser may activate the worker without delivering controllerchange
    // to this tab. Confirm activation of the requested worker before reloading.
    await new Promise<void>((resolve, reject) => {
      function finish(success: boolean) {
        clearInterval(timer)
        workers?.removeEventListener('controllerchange', confirm)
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
          try {
            next.postMessage({ type: 'activate-update' })
          } catch {
            finish(false)
          }
        }
      }
      const started = Date.now()
      const timer = setInterval(() => {
        if (Date.now() - started >= 15_000) finish(next.state === 'activated')
        else request()
      }, 1000)
      next.addEventListener('statechange', confirm)
      workers.addEventListener('controllerchange', confirm)
      request()
    })
    window.location.reload()
  }
  const checkUpdate = async () => {
    if (!registration) throw new Error('No active registration.')
    await registration.update()
  }
  return (
    <Context.Provider
      value={{
        supported: workerEnabled,
        issue,
        retry: () => setAttempt((value) => value + 1),
        ready,
        update: !!waiting,
        install,
        installed,
        applyUpdate,
        checkUpdate,
        status,
        setStatus,
      }}
    >
      {children}
    </Context.Provider>
  )
}

export function useOffline() {
  const offline = useContext(Context)
  if (!offline) throw new Error('OfflineProvider is missing.')
  return offline
}
