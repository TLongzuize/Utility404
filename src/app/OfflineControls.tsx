import { useLanguage } from './LanguageProvider'
import { useEffect, useState } from 'react'
import { fileSize, message } from '../engine/validation'
import { Icon } from './icons'
import { useOffline } from './OfflineProvider'

type Status = { runtime: number; packs: { id: string; count: number; bytes: number; installed: boolean }[] }
type Reply = { type: 'progress'; done: number; total: number } | { type: 'status'; value: Status } | { type: 'error'; message: string }

async function request(type: string, id?: string, progress?: (label: string) => void): Promise<Status> {
  const worker = navigator.serviceWorker.controller
  if (!worker) throw new Error('The offline service worker is still starting.')
  const channel = new MessageChannel()
  return new Promise((resolve, reject) => {
    let timeout: ReturnType<typeof setTimeout>
    const close = () => { clearTimeout(timeout); channel.port1.close() }
    const restart = () => {
      clearTimeout(timeout)
      timeout = setTimeout(() => { close(); reject(new Error('The offline cache did not respond. Try again.')) }, 60_000)
    }
    restart()
    channel.port1.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.type === 'progress') { progress?.(`${data.done} / ${data.total} files cached`); restart(); return }
      close()
      if (data.type === 'status') resolve(data.value)
      else reject(new Error(data.message))
    }
    worker.postMessage({ type, id }, [channel.port2])
  })
}

export default function OfflineControls() {
  const { t } = useLanguage()
  const offline = useOffline()
  const [status, setStatus] = useState<Status>()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => {
    let active = true
    if (offline.ready) void request('status').then(value => { if (active) setStatus(value) }).catch(error => { if (active) setError(message(error)) })
    return () => { active = false }
  }, [offline.ready])
  const perform = async (type: string, id?: string) => {
    setBusy(true)
    setProgress('')
    setError('')
    setNote('')
    try { setStatus(await request(type, id, setProgress)); setNote(type === 'clear-tools' ? 'Cached tool resources cleared.' : 'Offline pack installed.') }
    catch (error) { setError(message(error)) }
    finally { setBusy(false); setProgress('') }
  }
  return <section className="panel preference-panel offline-settings" aria-label="Offline and installation">
    <div className="preference-row"><div><h2>{t('Offline availability')}</h2><p>{offline.ready ? 'The app shell and foundation tools are ready offline. Tool assets also cache as you use them.' :
      offline.supported ? 'The offline shell is preparing.' : 'Offline installation requires a production build on HTTPS or localhost.'}</p></div><Icon name={offline.ready ? 'check' : 'offline'} /></div>
    <div className="preference-row"><div><h2>{t('Install Utility404')}</h2><p>{offline.installed ? 'Utility404 is installed on this device.' : 'Use your browser’s install menu. On iOS, use Share and Add to Home Screen.'}</p></div>
      {offline.install && !offline.installed && <button className="button primary" onClick={() => void offline.install?.().catch(error => setError(message(error)))}>{t('Install app')}</button>}</div>
    {status?.packs.map(pack => <div key={pack.id} className="preference-row"><div><h2>{t(pack.id === 'pdf' ? 'PDF offline pack' : 'All tool engines')}</h2><p>{pack.installed ? 'Installed' : `${pack.count} assets · ${fileSize(pack.bytes)}`}</p></div><button className="button secondary" disabled={busy || pack.installed || !navigator.onLine} onClick={() => void perform('install-pack', pack.id)}>{t(pack.installed ? 'Installed' : `Install ${pack.id === 'pdf' ? 'PDF pack' : 'all engines'}`)}</button></div>)}
    {offline.ready && <div className="preference-row"><div><h2>Cached tool resources</h2><p>{status?.runtime ?? 0} cached assets from tool use. Clearing keeps the application shell.</p></div><button className="button secondary" disabled={busy} onClick={() => void perform('clear-tools')}>{t('Clear tool caches')}</button></div>}
    {offline.ready && <div className="preference-row"><div><h2>{t('Application updates')}</h2><p>{offline.update ? 'A new build is ready. Reloading clears temporary files and running jobs.' : 'Check the same host for a newer version.'}</p></div>
      <button className="button secondary" onClick={() => offline.update ? offline.applyUpdate() : void offline.checkUpdate().then(() => setNote('Update check completed.'), error => setError(message(error)))}>{t(offline.update ? 'Reload to update' : 'Check for updates')}</button></div>}
    {busy && <p className="progress" role="status">{progress || 'Updating the cache…'}</p>}
    {note && <p className="progress" role="status">{note}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </section>
}
