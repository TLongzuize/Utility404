import { useLanguage } from './LanguageProvider'
import { useEffect, useState } from 'react'
import { Icon } from './icons'
import { useOffline } from './OfflineProvider'
import { requestCache } from './offline-cache'
import { messageDetail, type UserMessage } from '../engine/messages'

export default function OfflineControls({ showOffline }: { showOffline: boolean }) {
  useEffect(() => {
    if (!showOffline) return
    const frame = requestAnimationFrame(() => document.getElementById('offline-controls')?.focus())
    return () => cancelAnimationFrame(frame)
  }, [showOffline])
  const { t, size } = useLanguage()
  const offline = useOffline()
  const { status, setStatus } = offline
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<[number, number]>()
  const [error, setError] = useState<UserMessage>()
  const [note, setNote] = useState('')
  const perform = async (type: 'clear-tools' | 'install-pack', id?: string) => {
    setBusy(true)
    setProgress(undefined)
    setError(undefined)
    setNote('')
    try {
      setStatus(await requestCache(type, id, (done, total) => setProgress([done, total])))
      setNote(type === 'clear-tools' ? 'Cached tool resources cleared.' : 'Offline pack installed.')
    } catch {
      setError({ key: type === 'install-pack' ? 'Could not install the offline pack. Check your connection and browser storage, then retry.' : 'Could not clear the tool caches. Wait for any pack installation and try again.' })
      setStatus(await requestCache('status').catch(() => undefined))
    } finally { setBusy(false); setProgress(undefined) }
  }
  return <section className="panel preference-panel offline-settings" aria-label={t('Offline and installation')}>
    <div className="preference-row offline-heading"><div><h2>{t('Offline availability')}</h2><p>{t(status?.shell ? 'The app shell and foundation tools are ready offline. Tool assets also cache as you use them.' :
      offline.ready ? 'Offline readiness has not been confirmed.' : offline.supported ? 'The offline shell is preparing.' : 'Offline installation requires a production build on HTTPS or localhost.')}</p></div><Icon name={status?.shell ? 'check' : 'offline'} /></div>
    <div className="preference-row"><div><h2>{t('Install Utility404')}</h2><p>{t(offline.installed ? 'Utility404 is installed on this device.' : 'Use your browser’s install menu. On iOS, use Share and Add to Home Screen.')}</p></div>
      {offline.install && !offline.installed && <button className="button primary" onClick={() => void offline.install?.().catch(cause => setError(messageDetail(cause)))}>{t('Install app')}</button>}</div>
    {status?.packs.map(pack => <div key={pack.id} className="preference-row" data-installed={pack.installed}><div><h2>{t(pack.id === 'pdf' ? 'PDF offline pack' : 'All tool engines')}</h2><p>{pack.installed ? t('Installed') : t('{count} assets · {size}', { count: pack.count, size: size(pack.bytes) })}</p></div><button className="button secondary" disabled={busy || pack.installed || !navigator.onLine} onClick={() => void perform('install-pack', pack.id)}>{t(pack.installed ? 'Installed' : pack.id === 'pdf' ? 'Install PDF pack' : 'Install all engines')}</button></div>)}
    {offline.ready && <div className="preference-row"><div><h2>{t('Cached tool resources')}</h2><p>{status ? t('{count} cached assets from tool use. Clearing keeps the application shell.', { count: status.runtime }) : t('The cache size is unavailable.')}</p></div><button className="button secondary" disabled={busy} onClick={() => void perform('clear-tools')}>{t('Clear tool caches')}</button></div>}
    {offline.ready && <div className="preference-row"><div><h2>{t('Application updates')}</h2><p>{t(offline.update ? 'A new build is ready. Reloading clears temporary files and running jobs.' : 'Check the same host for a newer version.')}</p></div>
      <button className="button secondary" onClick={() => offline.update ? offline.applyUpdate() : void offline.checkUpdate().then(() => setNote('Update check completed.'), cause => setError(messageDetail(cause)))}>{t(offline.update ? 'Reload to update' : 'Check for updates')}</button></div>}
    {busy && <p className="progress" role="status">{progress && <progress value={progress[0]} max={progress[1]} />}{progress ? t('{done} / {total} files cached', { done: progress[0], total: progress[1] }) : t('Updating the cache…')}</p>}
    {note && <p className="progress" role="status">{t(note)}</p>}
    {error && <p className="error" role="alert">{t(error)}</p>}
  </section>
}
