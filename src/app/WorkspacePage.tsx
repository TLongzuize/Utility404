import { useLanguage } from './LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { download } from '../components/download'
import { SendFiles } from '../components/WorkspaceTransfer'
import { bundleFiles } from '../engine/export'
import { ConfirmDialog, type Confirmation } from '../components/ConfirmDialog'
import { toolsById } from '../tools/registry'
import { Empty } from './Catalog'
import { Icon, ToolIcon } from './icons'
import { useWorkspace } from './WorkspaceProvider'

type View = 'workspace' | 'queue' | 'history'

export default function WorkspacePage({ view, toast }: { view: View; toast: (message: string) => void }) {
  const { t, size, error: localError, name, locale } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [checked, setChecked] = useState<string[]>([])
  const [pageSize, setPageSize] = useState(60)
  const [sending, setSending] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [confirmation, confirm] = useState<Confirmation>()
  const picker = useRef<HTMLInputElement>(null)
  const addFiles = useRef<HTMLButtonElement>(null)
  const activeTab = useRef<HTMLAnchorElement>(null)
  const zipController = useRef<AbortController | null>(null)
  useEffect(() => () => zipController.current?.abort(), [])
  const [query, search] = useState('')
  const [order, sort] = useState('original')
  const visible = state.files.filter(({ file }) =>
    file.name.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)),
  )
  if (order === 'name') visible.sort((a, b) => a.file.name.localeCompare(b.file.name, locale))
  if (order === 'largest') visible.sort((a, b) => b.file.size - a.file.size)
  const selected = visible.filter((item) => checked.includes(item.id))
  const total = state.files.reduce((size, item) => size + item.file.size, 0)
  const queued = state.queue.filter((item) => item.status === 'Running' || item.status === 'Queued').length
  const finished = state.queue.filter((item) => item.status !== 'Queued' && item.status !== 'Running')
  const saved = state.files.filter((item) => item.saved).length
  const reviewRemoval = (ids: string[], all: boolean) => {
    const chosen = state.files.filter((item) => ids.includes(item.id))
    const stored = chosen.filter((item) => item.saved).length
    const remove = () => workspace.remove(ids, !all)
    const success = all ? 'Workspace files cleared.' : 'Selection removed.'
    if (!all && !stored) {
      void update(remove, success)
      return
    }
    confirm({
      title: t(all ? 'Clear all files' : 'Remove selected'),
      detail: t(
        all
          ? 'Remove {temp} temporary files and {saved} saved copies shown here. This also clears the previous undo and any pending transfer. Queue inputs and results already open in a tool stay in this tab.'
          : 'Remove {temp} temporary files and {saved} saved copies shown here. Undo is available for the temporary files only.',
        { temp: chosen.length - stored, saved: stored },
      ),
      focusAfterConfirm: addFiles,
      action: async () => {
        await remove()
        toast(success)
      },
    })
  }
  const zip = async () => {
    if (zipController.current) return
    const guard = new AbortController()
    zipController.current = guard
    setExporting(true)
    try {
      const zip = await bundleFiles(
        selected.map((item) => item.file),
        guard.signal,
      )
      download(zip, 'utility404-workspace.zip')
    } catch (error) {
      if (!guard.signal.aborted) toast(localError(error))
    } finally {
      zipController.current = null
      setExporting(false)
    }
  }
  const savingFailure =
    'Cannot save files in this browser. Allow site storage or keep working with temporary files.'
  const toggle = (id: string) =>
    setChecked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]))
  const update = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action()
      toast(success)
    } catch (error) {
      toast(localError(error))
    }
  }

  return (
    <>
      <div className="page-heading">
        <h1>{t('Local Workspace')}</h1>
        <p>{t('Keep files together and reuse results across tools.')}</p>
      </div>
      <nav className="chips workspace-tabs" aria-label={t('Workspace views')}>
        <a href="#/workspace" aria-current={view === 'workspace' ? 'page' : undefined}>
          {t('Files · {count}', { count: state.files.length })}
        </a>
        <a href="#/queue" ref={activeTab} aria-current={view === 'queue' ? 'page' : undefined}>
          {t('Queue')}
          {queued > 0 ? ` · ${queued}` : ''}
        </a>
        <a href="#/history" aria-current={view === 'history' ? 'page' : undefined}>
          {t('History')}
        </a>
      </nav>
      {confirmation && <ConfirmDialog confirmation={confirmation} close={() => confirm(undefined)} />}
      {view === 'workspace' && (
        <>
          <input
            ref={picker}
            className="file-input"
            type="file"
            tabIndex={-1}
            multiple
            aria-label={t('Add files from device')}
            onChange={(event) => {
              workspace.add(Array.from(event.target.files ?? []))
              event.target.value = ''
            }}
          />
          <div className="panel workspace-panel">
            <div className="section-heading">
              <div>
                <h2>{t('Workspace files')}</h2>
                <p>{t('{count} files · {size}', { count: state.files.length, size: size(total) })}</p>
              </div>
              <button ref={addFiles} className="button primary" onClick={() => picker.current?.click()}>
                <Icon name="plus" size={17} /> {t('Add files')}
              </button>
            </div>
            {state.files.length ? (
              <>
                <div className="workspace-filter">
                  <label className="control">
                    {t('workspace.search')}
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => {
                        search(event.target.value)
                        setChecked([])
                      }}
                    />
                  </label>
                  <label className="control">
                    {t('workspace.sort')}
                    <select value={order} onChange={(event) => sort(event.target.value)}>
                      {['original', 'name', 'largest'].map((key) => (
                        <option key={key} value={key}>
                          {t('workspace.' + key)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {!visible.length && <p role="status">{t('workspace.noMatch')}</p>}
                <div className="selection-bar" hidden={!visible.length}>
                  <button
                    className="quiet-button"
                    onClick={() =>
                      setChecked(selected.length === visible.length ? [] : visible.map((item) => item.id))
                    }
                  >
                    {t(selected.length === visible.length ? 'Deselect all files' : 'Select all files')}
                  </button>
                  <span role="status">{t('{count} selected', { count: selected.length })}</span>
                </div>
                <div
                  className="workspace-actions selection-actions"
                  data-active={Boolean(selected.length || exporting)}
                >
                  <button
                    className="button secondary"
                    disabled={!selected.length}
                    onClick={() => setSending(true)}
                  >
                    <Icon name="arrow" size={17} /> {t('Send to tool')}
                  </button>
                  <button className="button secondary" disabled={!selected.length || exporting} onClick={zip}>
                    {t(exporting ? 'Creating ZIP…' : 'Download selection as ZIP')}
                  </button>
                  {exporting && (
                    <button className="button secondary" onClick={() => zipController.current?.abort()}>
                      {t('Cancel ZIP export')}
                    </button>
                  )}
                  {state.saving && (
                    <button
                      className="button secondary"
                      disabled={!selected.length || state.busy}
                      onClick={() =>
                        void update(() => workspace.save(checked), 'Selection saved on this device.')
                      }
                    >
                      {t('Save selected locally')}
                    </button>
                  )}
                  <button
                    className="button secondary"
                    disabled={!selected.length || state.busy}
                    onClick={() => reviewRemoval(checked, false)}
                  >
                    {t('Remove selected')}
                  </button>
                </div>
                <ul className="file-list workspace-list">
                  {visible.slice(0, pageSize).map((item) => (
                    <li key={item.id} data-saved={item.saved}>
                      <label className="workspace-pick">
                        <input
                          type="checkbox"
                          aria-label={t('Select {file}', { file: item.file.name })}
                          checked={checked.includes(item.id)}
                          onChange={() => toggle(item.id)}
                        />
                        <Icon name="file" size={17} />
                        <span className="file-description">
                          <strong>{item.file.name}</strong>
                          <small>
                            {size(item.file.size)} · {t(item.saved ? 'Saved locally' : 'Temporary')}
                          </small>
                        </span>
                      </label>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={t('Download {file}', { file: item.file.name })}
                        onClick={() => download(item.file, item.file.name)}
                      >
                        <Icon name="download" size={17} />
                      </button>
                    </li>
                  ))}
                </ul>
                {pageSize < visible.length && (
                  <button className="button secondary" onClick={() => setPageSize((size) => size + 60)}>
                    {t('Show more files')}
                  </button>
                )}
                <div className="workspace-actions workspace-bottom">
                  <button
                    className="quiet-button"
                    disabled={state.busy}
                    onClick={() =>
                      reviewRemoval(
                        state.files.map((item) => item.id),
                        true,
                      )
                    }
                  >
                    {t('Clear all files')}
                  </button>
                  {state.canUndo && (
                    <button
                      className="quiet-button"
                      disabled={state.busy}
                      onClick={() => workspace.undoRemove()}
                    >
                      {t('Undo remove')}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="workspace-empty">
                <img src={`${import.meta.env.BASE_URL}assets/mark.svg`} width="56" alt="" />
                <p>{t('Add files here or save output from any file tool.')}</p>
                {state.canUndo && (
                  <button className="button secondary" onClick={() => workspace.undoRemove()}>
                    {t('Undo remove')}
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="workspace-storage panel">
            <div>
              <h2>
                <Icon name="lock" size={18} /> {t('Optional file saving')}
              </h2>
              <p>
                {t(
                  state.saving
                    ? 'Select files above to keep them in this browser. New files start as temporary.'
                    : 'Temporary files disappear when you reload or close this tab.',
                )}
              </p>
            </div>
            <button
              className="button secondary"
              disabled={state.busy}
              onClick={() =>
                state.saving
                  ? confirm({
                      title: t('Disable saving and delete stored copies'),
                      detail: t(
                        'Delete all saved copies in this browser, including {saved} in this tab. These files stay temporary here until you reload or close this tab.',
                        { saved },
                      ),
                      action: async () => {
                        await workspace.deleteSaved(true)
                        toast('Saving disabled and stored copies deleted.')
                      },
                    })
                  : void workspace.enableSaving().then(
                      () => toast('File saving enabled. Select which files to keep.'),
                      () => toast(savingFailure),
                    )
              }
            >
              {t(state.saving ? 'Disable saving and delete stored copies' : 'Enable file saving')}
            </button>
          </div>
          {state.storageError && (
            <p role="alert" className="error">
              {t(state.saving ? state.storageError : savingFailure)}
            </p>
          )}
          {sending && <SendFiles files={selected.map((item) => item.file)} close={() => setSending(false)} />}
        </>
      )}
      {view === 'queue' &&
        (state.queue.length ? (
          <section className="panel workspace-panel">
            <div className="section-heading">
              <div>
                <h2>{t('Processing queue')}</h2>
                <p>{t('{count} active or waiting', { count: queued })}</p>
              </div>
              <button
                className="button secondary"
                disabled={!finished.length}
                onClick={() =>
                  confirm({
                    title: t('Clear finished jobs'),
                    focusAfterConfirm: activeTab,
                    detail: t(
                      'Remove {count} finished job entries and any inputs they retained for retry. Active jobs and files already in Local Workspace are managed separately.',
                      { count: finished.length },
                    ),
                    action: () => workspace.clearFinished(finished.map((item) => item.id)),
                  })
                }
              >
                {t('Clear finished jobs')}
              </button>
            </div>
            <p className="workflow-note">
              {t(
                'Queue inputs and status live in this tab. You can navigate between tools while a job runs. Reloading or closing the tab releases every queue input.',
              )}
            </p>
            <ul className="file-list workspace-list">
              {state.queue.map((item) => (
                <li key={item.id} data-status={item.status}>
                  <ToolIcon id={item.tool} size={24} />
                  <div className="file-description">
                    <strong>{toolsById.has(item.tool) ? name(toolsById.get(item.tool)!) : item.tool}</strong>
                    <small>
                      {t(item.status)}
                      {item.count > 0 && <> · {t('{count} files', { count: item.count })}</>}
                      {item.progress && item.status === 'Running' && (
                        <>
                          {' '}
                          ·{' '}
                          {t('{done} / {total} processed', {
                            done: item.progress[0],
                            total: item.progress[1],
                          })}
                        </>
                      )}
                    </small>
                    {item.error && <small role="alert">{t(item.error)}</small>}
                  </div>
                  {(item.status === 'Queued' || item.status === 'Running') && (
                    <button className="button secondary" onClick={() => workspace.cancel(item.id)}>
                      {t('Cancel job')}
                    </button>
                  )}
                  {(item.status === 'Canceled' || item.status === 'Failed') && (
                    <button className="button secondary" onClick={() => workspace.retry(item.id)}>
                      {t('Retry job')}
                    </button>
                  )}
                  {item.text !== undefined && (
                    <button
                      className="button secondary"
                      onClick={() =>
                        download(
                          new Blob([item.text!], { type: 'text/plain' }),
                          `${item.tool}.${toolsById.get(item.tool)?.outputExtension ?? 'txt'}`,
                        )
                      }
                    >
                      {t('Download text')}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <a className="text-link" href="#/workspace">
              {t('View workspace files')} <Icon name="arrow" size={16} />
            </a>
          </section>
        ) : (
          <Empty
            title={t('Queue is empty')}
            text={t('Use Add to queue from a tool to process inputs in the background.')}
            icon="workflow"
            action={
              <a href="#/tools" className="button secondary">
                {t('Explore tools')}
              </a>
            }
          />
        ))}
      {view === 'history' &&
        (state.history.length ? (
          <section className="panel workspace-panel">
            <div className="section-heading">
              <div>
                <h2>{t('Processing history')}</h2>
                <p>{t('Tool names, time and outcomes in this tab.')}</p>
              </div>
              <button className="button secondary" onClick={() => workspace.clearHistory()}>
                {t('Clear processing history')}
              </button>
            </div>
            <ul className="file-list workspace-list">
              {state.history.map((item) => (
                <li key={item.id} data-status={item.status}>
                  <ToolIcon id={item.tool} size={24} />
                  <span className="file-description">
                    <strong>{toolsById.has(item.tool) ? name(toolsById.get(item.tool)!) : item.tool}</strong>
                    <small>
                      {t(item.status)} · {new Date(item.at).toLocaleString(locale)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <Empty
            title={t('No processing history')}
            text={t('Completed, failed and canceled jobs appear here during this session.')}
            icon="clock"
          />
        ))}
    </>
  )
}
