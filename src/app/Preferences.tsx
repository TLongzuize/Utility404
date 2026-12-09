import { useLanguage } from './LanguageProvider'
import { lazy, Suspense, useEffect, useState } from 'react'
import { fileSize } from '../engine/validation'
import type { Dispatch, SetStateAction } from 'react'
import { download } from '../components/download'
import { useWorkspace } from './WorkspaceProvider'
import { Icon } from './icons'
import { defaults, type Settings } from './state'
import { tools } from '../tools/registry'

const OfflineControls = lazy(() => import('./OfflineControls'))

export type PreferenceProps = { settings: Settings; setSettings: Dispatch<SetStateAction<Settings>>; toast: (message: string) => void }

export function Preferences({ settings, setSettings, toast }: PreferenceProps) {
  const { t, language, setLanguage } = useLanguage()
  return <>
    <div className="page-heading"><h1>{t('Settings')}</h1><p>{t('Customize your local workspace.')}</p></div>
    <div className="panel preference-panel">
      <div className="preference-row"><div><h2>{t('Appearance')}</h2><p>{t('Choose a theme or follow your device theme.')}</p></div><select aria-label={t('Color theme')} value={settings.theme} onChange={event => setSettings(state => ({ ...state, theme: event.target.value as Settings['theme'] }))}><option value="system">{t('System')}</option><option value="light">{t('Light')}</option><option value="dark">{t('Dark')}</option></select></div>
      <div className="preference-row"><div><h2>{t('Language')}</h2><p>{t('Choose the app language.')}</p></div><select aria-label={t('Language')} value={language} onChange={event => setLanguage(event.target.value as 'en' | 'vi')}><option value="en">English</option><option value="vi">Tiếng Việt</option></select></div>
      <div className="preference-row"><div><h2>{t('Recently used tools')}</h2><p>{t('Remember tool names in this browser.')}</p></div><label className="check-label"><input type="checkbox" checked={settings.rememberRecent} onChange={event => { const enabled = event.target.checked; setSettings(state => ({ ...state, rememberRecent: enabled, recent: enabled ? state.recent : [] })) }} /> {t('Remember tools')}</label></div>
      <div className="preference-row"><div><h2>{t('Keyboard shortcuts')}</h2><p>{t('Open global tool search.')}</p></div><div><kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd> or <kbd>/</kbd></div></div>
      <div className="preference-row"><div><h2>{t('Restore defaults')}</h2><p>Reset the appearance, favorites and history.</p></div><button className="button secondary" onClick={() => { setSettings(defaults); toast('Settings reset.') }}>{t('Reset settings')}</button></div>
    </div>
  </>
}

export function Privacy({ settings, setSettings, toast }: PreferenceProps) {
  const { t } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [storage, setStorage] = useState<StorageEstimate>()
  useEffect(() => {
    let active = true
    void navigator.storage?.estimate?.().then(estimate => { if (active) setStorage(estimate) }).catch(() => {})
    return () => { active = false }
  }, [settings, state.files])
  return <>
    <div className="page-heading"><h1>{t('Privacy Center')}</h1><p>See how Utility404 handles data on this device.</p></div>
    <div className="privacy-summary panel"><span className="tool-icon tone-security"><Icon name="shield" /></span><div><h2>Processing stays on this device</h2><p>All {tools.length} tools process data in this browser. The app loads code and assets from its own host. Utility404 has no accounts, analytics, ads, or file uploads.</p></div></div>
    <div className="panel preference-panel">
      <div className="preference-row"><div><h2>Local preferences</h2><p>{settings.favorites.length} favorites · {settings.recent.length} recent tools. Text and files are temporary.</p></div><button className="button secondary" onClick={() => download(new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' }), 'utility404-settings.json')}><Icon name="download" size={17} /> Export settings</button></div>
      <div className="preference-row"><div><h2>Recent tool history</h2><p>Delete the list of recently opened tools.</p></div><button className="button secondary" disabled={!settings.recent.length} onClick={() => { setSettings(state => ({ ...state, recent: [] })); toast('Recent tools cleared.') }}>{t('Clear history')}</button></div>
      <div className="preference-row"><div><h2>Processing history</h2><p>{state.history.length} job outcomes stored in this tab.</p></div><button className="button secondary" disabled={!state.history.length} onClick={() => { workspace.clearHistory(); toast('Processing history cleared.') }}>{t('Clear processing history')}</button></div>
      <div className="preference-row"><div><h2>{t('Workspace files')}</h2><p>{state.files.filter(item => item.saved).length} saved locally · {state.files.filter(item => !item.saved).length} temporary</p></div><a className="text-link" href="#/workspace">Manage files <Icon name="arrow" size={16} /></a></div>
      {state.saving && <div className="preference-row"><div><h2>Saved copies</h2><p>Delete saved files from local browser storage.</p></div><button className="button secondary" disabled={state.busy} onClick={() => void workspace.deleteSaved().then(() => toast('Saved files deleted.'), error => toast(String(error)))}>{t('Delete saved files')}</button></div>}
      <div className="preference-row"><div><h2>Browser storage</h2><p>Estimate for this origin, including application assets. Your browser controls its quota.</p></div><strong>{storage?.usage === undefined ? 'Estimate unavailable' : fileSize(storage.usage)}</strong></div>
      <div className="preference-row"><div><h2>Reset local settings</h2><p>Restore defaults and clear favorites and recent tool names.</p></div><button className="button secondary" onClick={() => { setSettings(defaults); toast('Local settings reset.') }}>{t('Reset settings')}</button></div>
    </div>
    <Suspense fallback={<p role="status">Loading offline controls…</p>}><OfflineControls /></Suspense>
  </>
}
