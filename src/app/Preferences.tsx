import { displayVersion } from '../version'
import { useLanguage } from './LanguageProvider'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { download } from '../components/download'
import { useWorkspace } from './WorkspaceProvider'
import { Icon } from './icons'
import { useOffline } from './OfflineProvider'
import { defaults, type Settings } from './state'
import { tools } from '../tools/registry'
import { ConfirmDialog, type Confirmation } from '../components/ConfirmDialog'
import { clearSavedWorkflows, subscribeToWorkflows, workflowStorageSummary } from '../engine/workflow-storage'

const OfflineControls = lazy(() => import('./OfflineControls'))

export type PreferenceProps = {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
  toast: (message: string) => void
}

export function Preferences({
  settings,
  setSettings,
  toast,
  showOffline,
}: PreferenceProps & { showOffline: boolean }) {
  const { t, language, setLanguage } = useLanguage()
  const { update } = useOffline()
  return (
    <>
      <div className="page-heading">
        <h1>{t('Settings')}</h1>
        <p>{t('Customize your local workspace.')}</p>
        <small className="app-version">Utility404 v{displayVersion} · EVOLUTION</small>
      </div>
      <div className="panel preference-panel settings-panel">
        <div className="preference-row">
          <div>
            <h2>
              <Icon name="sun" /> {t('Appearance')}
            </h2>
            <p>{t('Choose a theme or follow your device theme.')}</p>
          </div>
          <select
            aria-label={t('Color theme')}
            value={settings.theme}
            onChange={(event) =>
              setSettings((state) => ({ ...state, theme: event.target.value as Settings['theme'] }))
            }
          >
            <option value="system">{t('System')}</option>
            <option value="light">{t('Light')}</option>
            <option value="dark">{t('Dark')}</option>
          </select>
        </div>
        <div className="preference-row">
          <div>
            <h2>
              <Icon name="globe" /> {t('Language')}
            </h2>
            <p>{t('Choose the app language.')}</p>
          </div>
          <select
            aria-label={t('Language')}
            value={language}
            onChange={(event) => setLanguage(event.target.value as 'en' | 'vi')}
          >
            <option value="en">English</option>
            <option value="vi">Tiếng Việt</option>
          </select>
        </div>
        <div className="preference-row">
          <div>
            <h2>
              <Icon name="clock" /> {t('Recently used tools')}
            </h2>
            <p>{t('Remember tool names in this browser.')}</p>
          </div>
          <label className="check-label">
            <input
              type="checkbox"
              checked={settings.rememberRecent}
              onChange={(event) => {
                const enabled = event.target.checked
                setSettings((state) => ({
                  ...state,
                  rememberRecent: enabled,
                  recent: enabled ? state.recent : [],
                }))
              }}
            />{' '}
            {t('Remember tools')}
          </label>
        </div>
        <div className="preference-row">
          <div>
            <h2>
              <Icon name="command" /> {t('Keyboard shortcuts')}
            </h2>
            <p>{t('Open global tool search.')}</p>
          </div>
          <div>
            <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> {t('or')} <kbd>/</kbd>
          </div>
        </div>
        <div className="preference-row">
          <div>
            <h2>
              <Icon name="settings" /> {t('Restore defaults')}
            </h2>
            <p>
              {t(
                'Reset appearance, favorites, recent tools and tool options. To delete workflows or files, use Privacy Center.',
              )}
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() => {
              setSettings(defaults)
              toast('Settings reset.')
            }}
          >
            {t('Reset settings')}
          </button>
        </div>
      </div>
      <details className="panel preference-panel advanced-settings" open={showOffline}>
        <summary id="offline-controls">
          {t('Advanced settings')}
          <span>{t('Offline access, installation and updates')}</span>
          {update && (
            <span className="update-hint" role="status">
              {t('A new version is ready.')}
            </span>
          )}
        </summary>
        <Suspense fallback={<p role="status">{t('Loading offline controls…')}</p>}>
          <OfflineControls showOffline={showOffline} />
        </Suspense>
      </details>
    </>
  )
}

export function Privacy({ settings, setSettings, toast }: PreferenceProps) {
  const { status } = useOffline()
  const { t, size } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [storage, setStorage] = useState<StorageEstimate>()
  const [workflows, setWorkflows] = useState(workflowStorageSummary)
  const [confirmation, confirm] = useState<Confirmation>()
  const reviewWorkflows = useRef<HTMLAnchorElement>(null)
  const saved = state.files.filter((item) => item.saved).length
  const workflowCounts = {
    workflows: workflows.workflows,
    textWorkflows: workflows.textWorkflows,
    textOptions: workflows.textOptions,
  }
  useEffect(() => subscribeToWorkflows(() => setWorkflows(workflowStorageSummary())), [])
  useEffect(() => {
    let active = true
    void navigator.storage
      ?.estimate?.()
      .then((estimate) => {
        if (active) setStorage(estimate)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [settings, state.files])
  return (
    <>
      <div className="page-heading">
        <h1>{t('Privacy Center')}</h1>
      </div>
      <div className="privacy-summary panel">
        <span className="tool-icon tone-security">
          <Icon name="shield" />
        </span>
        <div>
          <h2>{t('Processing stays on this device')}</h2>
          <a href="#/extensions">{t('extensions.files')}</a>
          <p>
            {t(
              'All {count} tools process data in this browser. The app loads code and assets from its own host. Utility404 has no accounts, analytics, ads, or file uploads.',
              { count: tools.length },
            )}
          </p>
        </div>
      </div>
      <div className="panel preference-panel">
        <div className="preference-row">
          <div>
            <h2>{t('Local preferences')}</h2>
            <p>
              {t('{favorites} favorites · {recent} recent tools', {
                favorites: settings.favorites.length,
                recent: settings.recent.length,
              })}
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() =>
              download(
                new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' }),
                'utility404-settings.json',
              )
            }
          >
            <Icon name="download" size={17} /> {t('Export settings')}
          </button>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Recent tool history')}</h2>
            <p>{t('Delete the list of recently opened tools.')}</p>
          </div>
          <button
            className="button secondary"
            disabled={!settings.recent.length}
            onClick={() => {
              setSettings((state) => ({ ...state, recent: [] }))
              toast('Recent tools cleared.')
            }}
          >
            {t('Clear history')}
          </button>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Processing history')}</h2>
            <p>{t('{count} job outcomes stored in this tab.', { count: state.history.length })}</p>
          </div>
          <button
            className="button secondary"
            disabled={!state.history.length}
            onClick={() => {
              workspace.clearHistory()
              toast('Processing history cleared.')
            }}
          >
            {t('Clear processing history')}
          </button>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Saved workflows')}</h2>
            <p>
              {t(
                workflows.unreadable
                  ? 'Saved workflow counts are unavailable.'
                  : 'Saved definitions ({workflows}) · With text options ({textWorkflows}) · Text fields ({textOptions})',
                workflowCounts,
              )}
            </p>
            <p>
              {t(
                'Saved definitions can include text you entered in step options, such as a filename or watermark. Workflow input and results stay in the open workflow unless you save or export them.',
              )}
            </p>
          </div>
          <div className="workspace-actions">
            <a ref={reviewWorkflows} className="text-link" href="#/workflows">
              {t('Review workflows')} <Icon name="arrow" size={16} />
            </a>
            <button
              className="button secondary"
              disabled={!workflows.exists}
              onClick={() =>
                confirm({
                  title: t('Delete saved workflows'),
                  detail: t(
                    workflows.unreadable
                      ? 'Remove all stored workflow definitions from this browser.'
                      : 'Remove the saved workflow definitions ({workflows}) and their text options ({textOptions}) from this browser. Settings and files have separate controls.',
                    workflowCounts,
                  ),
                  focusAfterConfirm: reviewWorkflows,
                  action: async () => {
                    await clearSavedWorkflows()
                    setWorkflows(workflowStorageSummary())
                    toast('Saved workflows deleted.')
                  },
                })
              }
            >
              {t('Delete saved workflows')}
            </button>
          </div>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Workspace files')}</h2>
            <p>
              {t('{saved} saved locally · {temporary} temporary', {
                saved,
                temporary: state.files.length - saved,
              })}
            </p>
          </div>
          <a className="text-link" href="#/workspace">
            {t('Manage files')} <Icon name="arrow" size={16} />
          </a>
        </div>
        {state.saving && (
          <div className="preference-row">
            <div>
              <h2>{t('Saved copies')}</h2>
              <p>{t('Delete saved files from local browser storage.')}</p>
            </div>
            <button
              className="button secondary"
              disabled={state.busy || !saved}
              onClick={() =>
                confirm({
                  title: t('Delete saved files'),
                  detail: t(
                    'Remove saved copies for this browser profile, including {saved} in this tab. Temporary files and inputs retained by the queue can be managed in Local Workspace.',
                    { saved },
                  ),
                  action: async () => {
                    await workspace.deleteSaved()
                    toast('Saved files deleted.')
                  },
                })
              }
            >
              {t('Delete saved files')}
            </button>
          </div>
        )}
        <div className="preference-row">
          <div>
            <h2>{t('Browser storage')}</h2>
            <p>
              {t('Estimate for this origin, including application assets. Your browser controls its quota.')}
            </p>
          </div>
          <strong>{storage?.usage === undefined ? t('Estimate unavailable') : size(storage.usage)}</strong>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Offline availability')}</h2>
            <p>
              {t(
                status?.shell
                  ? 'The app shell and foundation tools are ready offline. Tool assets also cache as you use them.'
                  : 'Offline readiness has not been confirmed.',
              )}
            </p>
          </div>
          <a className="text-link" href="#/settings?section=offline">
            {t('Manage in Settings')} <Icon name="arrow" size={16} />
          </a>
        </div>
        <div className="preference-row">
          <div>
            <h2>{t('Reset local settings')}</h2>
            <p>
              {t(
                'Reset appearance, favorites, recent tools and tool options. Use the separate controls for workflows, saved files and cached engines.',
              )}
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() => {
              setSettings(defaults)
              toast('Local settings reset.')
            }}
          >
            {t('Reset settings')}
          </button>
        </div>
      </div>
      {confirmation && <ConfirmDialog confirmation={confirmation} close={() => confirm(undefined)} />}
    </>
  )
}
