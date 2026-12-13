import { useLanguage } from './LanguageProvider'
import { useEffect, useState } from 'react'
import { Icon } from './icons'
import { useOffline } from './OfflineProvider'
import { requestCache } from './offline-cache'
import { messageDetail, type UserMessage } from '../engine/messages'

const issueText = {
  denied:
    'This browser blocked offline storage. You can still use tools online. Allow site storage and try again.',
  failed: 'Offline setup failed. Check your connection and available storage, then try again.',
  slow: 'Offline setup is taking longer than expected. You can keep using the app online or retry.',
  unconfirmed: 'Offline readiness has not been confirmed.',
}

export default function OfflineControls({ showOffline }: { showOffline: boolean }) {
  useEffect(() => {
    if (!showOffline) return
    const frame = requestAnimationFrame(() => {
      const section = document.getElementById('offline-controls')
      section?.focus({ preventScroll: true })
      section?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [showOffline])
  const { t, size } = useLanguage()
  const offline = useOffline()
  const { status, setStatus } = offline
  const [updating, setUpdating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<[number, number]>()
  const [error, setError] = useState<UserMessage>()
  const [note, setNote] = useState('')
  const perform = async (type: 'clear-tools' | 'install-pack' | 'remove-pack', id?: string) => {
    setBusy(true)
    setProgress(undefined)
    setError(undefined)
    setNote('')
    try {
      setStatus(await requestCache(type, id, (done, total) => setProgress([done, total])))
      setNote(
        type === 'remove-pack'
          ? 'offline.removed'
          : type === 'clear-tools'
            ? 'Cached tool resources cleared.'
            : 'Offline pack installed.',
      )
    } catch {
      setError({
        key:
          type === 'remove-pack'
            ? 'offline.error'
            : type === 'install-pack'
              ? 'Could not install the offline pack. Check your connection and browser storage, then retry.'
              : 'Could not clear the tool caches. Wait for any pack installation and try again.',
      })
      setStatus(await requestCache('status').catch(() => undefined))
    } finally {
      setBusy(false)
      setProgress(undefined)
    }
  }
  const update = async () => {
    setUpdating(true)
    setError(undefined)
    setNote('')
    try {
      if (offline.update) await offline.applyUpdate()
      else {
        await offline.checkUpdate()
        setNote('Update check completed.')
      }
    } catch {
      setError({ key: 'Could not update the app. Check your connection and try again.' })
    } finally {
      setUpdating(false)
    }
  }
  return (
    <section className="offline-settings" aria-label={t('Offline and installation')}>
      {offline.ready && (
        <div className="preference-row">
          <div>
            <h2>{t('Application updates')}</h2>
            <p>
              {t(
                offline.update
                  ? 'A new build is ready. Reloading clears temporary files and running jobs.'
                  : 'Updates are checked automatically. You choose when to reload.',
              )}
            </p>
          </div>
          <button className="button secondary" disabled={updating || busy} onClick={() => void update()}>
            {t(offline.update ? 'Reload to update' : 'Check for updates')}
          </button>
        </div>
      )}
      <div className="preference-row offline-heading">
        <div>
          <h2>
            <Icon name={status?.shell ? 'check' : 'offline'} size={18} /> {t('Offline availability')}
          </h2>
          <p role="status">
            {t(
              status?.shell
                ? 'The app shell and foundation tools are ready offline. Tool assets also cache as you use them.'
                : offline.issue
                  ? issueText[offline.issue]
                  : !offline.supported
                    ? 'Offline installation requires a production build on HTTPS or localhost.'
                    : offline.ready
                      ? 'Checking offline availability…'
                      : 'Preparing offline access…',
            )}
          </p>
        </div>
        {offline.issue && !status?.shell && (
          <button
            className="button secondary"
            disabled={busy || updating}
            onClick={() => {
              setNote('')
              setError(undefined)
              offline.retry()
            }}
          >
            {t('Retry offline setup')}
          </button>
        )}
      </div>
      <div className="preference-row">
        <div>
          <h2>{t('Install Utility404')}</h2>
          <p>
            {t(
              offline.installed
                ? 'Utility404 is installed on this device.'
                : 'Use your browser’s install menu. On iOS, use Share and Add to Home Screen.',
            )}
          </p>
        </div>
        {offline.install && !offline.installed && (
          <button
            className="button primary"
            onClick={() => void offline.install?.().catch((cause) => setError(messageDetail(cause)))}
          >
            {t('Install app')}
          </button>
        )}
      </div>
      {status?.packs.length ? (
        <p className="offline-hint">
          {t('Optional. Save tools in advance if you plan to use them without a connection.')}
        </p>
      ) : null}
      {status?.packs
        .filter(
          (pack) => pack.id === 'all' || !status.packs.some((other) => other.id === 'all' && other.installed),
        )
        .map((pack) => (
          <div key={pack.id} className="preference-row" data-installed={pack.installed}>
            <div>
              <h2>
                {t(
                  pack.id === 'ocr-eng'
                    ? 'English OCR'
                    : pack.id === 'ocr-vie'
                      ? 'Vietnamese OCR'
                      : pack.id === 'pdf'
                        ? 'PDF offline pack'
                        : 'All tool engines',
                )}
              </h2>
              <p>
                {pack.installed
                  ? t('Installed')
                  : t('{count} assets · {size}', { count: pack.count, size: size(pack.bytes) })}
              </p>
            </div>
            <button
              className="button secondary"
              disabled={busy || pack.installed || !navigator.onLine}
              onClick={() => void perform('install-pack', pack.id)}
            >
              {t(
                pack.installed
                  ? 'Installed'
                  : pack.id === 'ocr-eng'
                    ? 'Install English OCR'
                    : pack.id === 'ocr-vie'
                      ? 'Install Vietnamese OCR'
                      : pack.id === 'pdf'
                        ? 'Install PDF pack'
                        : 'Install all engines',
              )}
            </button>
            {pack.installed && (
              <button
                className="quiet-button"
                disabled={busy}
                aria-label={t('offline.remove') + ' ' + pack.id}
                onClick={() => void perform('remove-pack', pack.id)}
              >
                {t('offline.remove')}
              </button>
            )}
          </div>
        ))}
      {offline.ready && (
        <div className="preference-row">
          <div>
            <h2>{t('Cached tool resources')}</h2>
            <p>
              {status
                ? t('{count} cached assets from tool use. Clearing keeps the application shell.', {
                    count: status.runtime,
                  })
                : t('The cache size is unavailable.')}
            </p>
          </div>
          <button className="button secondary" disabled={busy} onClick={() => void perform('clear-tools')}>
            {t('Clear tool caches')}
          </button>
        </div>
      )}
      {busy && (
        <p className="progress" role="status">
          {progress && <progress value={progress[0]} max={progress[1]} />}
          {progress
            ? t('{done} / {total} files cached', { done: progress[0], total: progress[1] })
            : t('Updating the cache…')}
        </p>
      )}
      {note && (
        <p className="progress" role="status">
          {t(note)}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {t(error)}
        </p>
      )}
    </section>
  )
}
