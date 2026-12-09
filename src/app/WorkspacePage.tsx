import { useLanguage } from './LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { download } from '../components/download'
import { SendFiles } from '../components/WorkspaceTransfer'
import { bundleFiles } from '../engine/export'
import { fileSize, message } from '../engine/validation'
import { toolsById } from '../tools/registry'
import { Empty } from './Catalog'
import { Icon } from './icons'
import { useWorkspace } from './WorkspaceProvider'

type View = 'workspace' | 'queue' | 'history'

export default function WorkspacePage({ view, toast }: { view: View; toast: (message: string) => void }) {
  const { t } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [checked, setChecked] = useState<string[]>([])
  const [pageSize, setPageSize] = useState(60)
  const [sending, setSending] = useState(false)
  const [exporting, setExporting] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const zipController = useRef<AbortController | null>(null)
  useEffect(() => () => zipController.current?.abort(), [])
  const selected = state.files.filter(item => checked.includes(item.id))
  const total = state.files.reduce((size, item) => size + item.file.size, 0)
  const queued = state.queue.filter(item => item.status === 'Running' || item.status === 'Queued').length
  const zip = async () => {
    if (zipController.current) return
    const guard = new AbortController()
    zipController.current = guard
    setExporting(true)
    try {
      const zip = await bundleFiles(selected.map(item => item.file), guard.signal)
      download(zip, 'utility404-workspace.zip')
    } catch (error) { if (!guard.signal.aborted) toast(message(error)) }
    finally { zipController.current = null; setExporting(false) }
  }
  const toggle = (id: string) => setChecked(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])
  const update = async (action: () => Promise<unknown>, success: string) => {
    try { await action(); toast(success) } catch (error) { toast(message(error)) }
  }

  return <>
    <div className="page-heading"><h1>{t('Local Workspace')}</h1><p>Keep files together and reuse results across tools.</p></div>
    <nav className="chips workspace-tabs" aria-label="Workspace views">
      <a href="#/workspace" aria-current={view === 'workspace' ? 'page' : undefined}>Files · {state.files.length}</a>
      <a href="#/queue" aria-current={view === 'queue' ? 'page' : undefined}>{t('Queue')}{queued > 0 ? ` · ${queued}` : ''}</a>
      <a href="#/history" aria-current={view === 'history' ? 'page' : undefined}>{t('History')}</a>
    </nav>
    {view === 'workspace' && <>
      <input ref={picker} className="file-input" type="file" tabIndex={-1} multiple aria-label="Add files from device" onChange={event => {
        workspace.add(Array.from(event.target.files ?? [])); event.target.value = ''
      }} />
      <div className="panel workspace-panel">
        <div className="section-heading"><div><h2>{t('Workspace files')}</h2><p>{state.files.length} files · {fileSize(total)}</p></div><button className="button primary" onClick={() => picker.current?.click()}><Icon name="plus" size={17} /> {t('Add files')}</button></div>
        {state.files.length ? <>
          <div className="workspace-actions">
            <button className="button secondary" disabled={!selected.length} onClick={() => setSending(true)}><Icon name="arrow" size={17} /> {t('Send to tool')}</button>
            <button className="button secondary" disabled={!selected.length || exporting} onClick={zip}>{exporting ? 'Creating ZIP…' : 'Download selection as ZIP'}</button>
            {exporting && <button className="button secondary" onClick={() => zipController.current?.abort()}>Cancel ZIP export</button>}
            {state.saving && <button className="button secondary" disabled={!selected.length || state.busy} onClick={() => void update(() => workspace.save(checked), 'Selection saved on this device.')}>Save selected locally</button>}
            <button className="button secondary" disabled={!selected.length || state.busy} onClick={() => void update(() => workspace.remove(checked), 'Selection removed.')}>Remove selected</button>
          </div>
          <ul className="file-list workspace-list">{state.files.slice(0, pageSize).map(item => <li key={item.id}>
            <label className="workspace-pick"><input type="checkbox" aria-label={`Select ${item.file.name}`} checked={checked.includes(item.id)} onChange={() => toggle(item.id)} /><Icon name="file" size={17} />
              <span className="file-description"><strong>{item.file.name}</strong><small>{fileSize(item.file.size)} · {item.saved ? 'Saved locally' : 'Temporary'}</small></span>
            </label>
            <button type="button" className="icon-button" aria-label={`Download ${item.file.name}`} onClick={() => download(item.file, item.file.name)}><Icon name="download" size={17} /></button>
          </li>)}</ul>
          {pageSize < state.files.length && <button className="button secondary" onClick={() => setPageSize(size => size + 60)}>Show more files</button>}
          <div className="workspace-actions workspace-bottom"><button className="quiet-button" disabled={state.busy} onClick={() => void update(() => workspace.remove(state.files.map(item => item.id), false), 'Workspace files cleared.')}>{t('Clear all files')}</button>{state.canUndo && <button className="quiet-button" disabled={state.busy} onClick={() => workspace.undoRemove()}>Undo remove</button>}</div>
        </> : <div className="workspace-empty"><Icon name="workspace" size={28} /><p>Add files here or save output from any file tool.</p>{state.canUndo && <button className="button secondary" onClick={() => workspace.undoRemove()}>Undo remove</button>}</div>}
      </div>
      <div className="workspace-storage panel"><div><h2>{t('Optional file saving')}</h2><p>{state.saving ? 'Select files above to keep them in this browser. New files start as temporary.' : 'Temporary files disappear when you reload or close this tab.'}</p></div>
        <button className="button secondary" disabled={state.busy} onClick={() => void update(
          () => state.saving ? workspace.deleteSaved(true) : workspace.enableSaving(),
          state.saving ? 'Saving disabled and stored copies deleted.' : 'File saving enabled. Select which files to keep.',
        )}>{state.saving ? 'Disable saving and delete stored copies' : t('Enable file saving')}</button></div>
      {state.storageError && <p role="alert" className="error">{state.storageError}</p>}
      {sending && <SendFiles files={selected.map(item => item.file)} close={() => setSending(false)} />}
    </>}
    {view === 'queue' && (state.queue.length ? <section className="panel workspace-panel"><div className="section-heading"><div><h2>Processing queue</h2><p>{queued} active or waiting</p></div><button className="button secondary" onClick={() => workspace.clearFinished()}>Clear finished jobs</button></div>
      <ul className="file-list workspace-list">{state.queue.map(item => <li key={item.id}><Icon name="workflow" size={18} /><div className="file-description"><strong>{toolsById.get(item.tool)?.name ?? item.tool}</strong><small>{item.status}{item.count > 0 ? ` · ${item.count} files` : ''}{item.progress && item.status === 'Running' ? ` · ${item.progress.join('/')} processed` : ''}</small>{item.error && <small role="alert">{item.error}</small>}</div>
        {(item.status === 'Queued' || item.status === 'Running') && <button className="button secondary" onClick={() => workspace.cancel(item.id)}>Cancel job</button>}
        {(item.status === 'Canceled' || item.status === 'Failed') && <button className="button secondary" onClick={() => workspace.retry(item.id)}>Retry job</button>}
        {item.text !== undefined && <button className="button secondary" onClick={() => download(new Blob([item.text!], { type: 'text/plain' }), `${item.tool}.${toolsById.get(item.tool)?.outputExtension ?? 'txt'}`)}>Download text</button>}
      </li>)}</ul>
      <a className="text-link" href="#/workspace">View workspace files <Icon name="arrow" size={16} /></a>
    </section> : <Empty title="Queue is empty" text="Use Add to queue from a tool to process inputs in the background." icon="workflow" action={<a href="#/tools" className="button secondary">Explore tools</a>} />)}
    {view === 'history' && (state.history.length ? <section className="panel workspace-panel"><div className="section-heading"><div><h2>Processing history</h2><p>Tool names, time and outcomes in this tab.</p></div><button className="button secondary" onClick={() => workspace.clearHistory()}>{t('Clear processing history')}</button></div>
      <ul className="file-list workspace-list">{state.history.map(item => <li key={item.id}><Icon name="clock" size={18} /><span className="file-description"><strong>{toolsById.get(item.tool)?.name ?? item.tool}</strong><small>{item.status} · {new Date(item.at).toLocaleString()}</small></span></li>)}</ul>
    </section> : <Empty title="No processing history" text="Completed, failed and canceled jobs appear here during this session." icon="clock" />)}
  </>
}
