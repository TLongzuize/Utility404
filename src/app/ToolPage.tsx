import { useLanguage } from './LanguageProvider'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PickWorkspaceFiles, SendFiles } from '../components/WorkspaceTransfer'
import { useWorkspace } from './WorkspaceProvider'
import type { Options } from '../engine/types'
import { FieldControl } from '../components/FieldControl'
import { FilePreview, hasFilePreview } from '../components/FilePreview'
import { bundleFiles } from '../engine/export'
import { download } from '../components/download'
import { runTool } from '../engine/runner'
import type { JobResult, Tool } from '../engine/types'
import { initialOptions, safeName, stem, validateJob } from '../engine/validation'
import { messageDetail, type UserMessage } from '../engine/messages'
import { estimateJobMemory, memoryIssue } from '../engine/memory'
import { extraEngine } from '../tools/extra-engine'
import { categories } from '../tools/manifests'
import type { FavoriteProps } from './Catalog'
import { Icon, ToolIcon } from './icons'
import { requestCache } from './offline-cache'
import { useOffline } from './OfflineProvider'

const StructuredOutput = lazy(() => import('../components/StructuredOutput'))

export default function ToolPage({
  tool,
  favorites,
  toggleFavorite,
  toast,
  preset,
  savePreset,
}: {
  tool: Tool
  toast: (message: string) => void
  preset?: Options
  savePreset: (options: Options) => void
} & FavoriteProps) {
  const { t, name, size, locale } = useLanguage()
  const offline = useOffline()
  const { workspace, state } = useWorkspace()
  const [options, setOptions] = useState(() => initialOptions(tool.fields))
  const [files, setFiles] = useState<File[]>(() => workspace.receive(tool.id))
  const [transfer, setTransfer] = useState<'pick' | 'send' | null>(null)
  const [result, setResult] = useState<JobResult>()
  const [previewIndex, setPreviewIndex] = useState(0)
  const [error, setError] = useState<UserMessage>()
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<[number, number]>()
  const [dragging, setDragging] = useState(false)
  const [outputName, setOutputName] = useState('')
  const [exporting, setExporting] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const nextAction = useRef<HTMLButtonElement>(null)
  const followAction = useRef(false)
  useLayoutEffect(() => {
    if (followAction.current && document.activeElement === document.body) nextAction.current?.focus()
    followAction.current = false
  }, [running, result, error, exporting])
  useEffect(() => {
    workspace.clearTransfer(tool.id)
    return () => controller.current?.abort()
  }, [workspace, tool.id])
  const starred = favorites.includes(tool.id)
  const add = (chosen: File[]) => {
    if (!chosen.length || controller.current) return
    setFiles((existing) => (tool.files?.max === 1 ? [chosen[0]] : [...existing, ...chosen]))
    setError(undefined)
    setResult(undefined)
  }
  const move = (index: number, direction: number) => {
    setFiles((existing) => {
      const moved = [...existing]
      ;[moved[index], moved[index + direction]] = [moved[index + direction], moved[index]]
      return moved
    })
    setResult(undefined)
  }
  const start = async (event: React.FormEvent) => {
    event.preventDefault()
    if (controller.current || needsFiles || resourceIssue) return
    followAction.current = document.activeElement === nextAction.current
    setResult(undefined)
    setPreviewIndex(0)
    setError(undefined)
    setProgress(undefined)
    setRunning(true)
    const guard = new AbortController()
    controller.current = guard
    try {
      const reviewBatch = files.length > 1 && tool.workflowFiles === 'per-input' && tool.engine === 'image'
      const next = await runTool(tool, { options, files, reviewBatch }, guard.signal, (done, total) =>
        setProgress([done, total]),
      )
      setResult(next)
      const status = next.items?.some((item) => 'error' in item)
        ? next.files?.length
          ? 'Completed with errors'
          : 'Failed'
        : 'Completed'
      workspace.record(tool, status, files.length)
    } catch (failure) {
      if (guard.signal.aborted) toast('Processing canceled.')
      else setError(messageDetail(failure))
      workspace.record(tool, guard.signal.aborted ? 'Canceled' : 'Failed', files.length)
    } finally {
      followAction.current = document.activeElement === nextAction.current
      controller.current = null
      setRunning(false)
    }
  }
  const reset = () => {
    setOptions(initialOptions(tool.fields))
    setFiles([])
    setResult(undefined)
    setError(undefined)
    setOutputName('')
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result?.text ?? '')
      toast('Result copied.')
    } catch {
      toast('Clipboard access is unavailable. You can select or download the result.')
    }
  }

  const renamedFiles = () =>
    (result?.files ?? []).map((file, index, all) => {
      if (!outputName.trim()) return file
      const extension = file.name.slice(stem(file.name).length)
      const suffix = all.length > 1 ? `-${index + 1}` : ''
      return new File([file], safeName(`${outputName.trim()}${suffix}${extension}`), { type: file.type })
    })
  const exportAll = async () => {
    if (controller.current) return
    const guard = new AbortController()
    controller.current = guard
    setExporting(true)
    try {
      const zip = await bundleFiles(renamedFiles(), guard.signal)
      download(zip, `${outputName.trim() || 'utility404-results'}.zip`)
    } catch (failure) {
      if (!guard.signal.aborted) setError(messageDetail(failure))
    } finally {
      controller.current = null
      setExporting(false)
    }
  }
  const queue = () => {
    try {
      validateJob(tool, { options, files })
      workspace.enqueue(tool, { options, files })
      toast('Added to the processing queue.')
    } catch (error) {
      setError(messageDetail(error))
    }
  }
  const presets = tool.sensitive
    ? []
    : tool.fields.filter((field) => ['number', 'select', 'checkbox'].includes(field.type))
  const storePreset = () => {
    savePreset(Object.fromEntries(presets.map((field) => [field.id, options[field.id] ?? ''])))
    toast('Tool options saved.')
  }
  const loadPreset = () => {
    if (!preset) return
    setOptions((previous) => ({
      ...previous,
      ...Object.fromEntries(
        presets
          .filter((field) => typeof preset[field.id] === 'string')
          .map((field) => [field.id, preset[field.id]]),
      ),
    }))
    setResult(undefined)
    setError(undefined)
    toast('Saved options applied.')
  }
  const resultBytes = result?.files?.reduce((sum, file) => sum + file.size, 0)
  const inputBytes = result?.items
    ? result.items.reduce((sum, item) => ('output' in item ? sum + files[item.input].size : sum), 0)
    : files.reduce((sum, file) => sum + file.size, 0)
  const needsFiles = !!tool.files && files.length < tool.files.min
  const resourceIssue = memoryIssue(estimateJobMemory(tool, { options, files }))
  const hasFileResults = !!result?.files?.length
  const hasTextResult = result?.text !== undefined
  const resultReady = hasFileResults || hasTextResult
  const compression = tool.id === 'image-compress' && inputBytes > 0 && resultBytes !== undefined
  const change = compression ? resultBytes - inputBytes : 0
  const output = renamedFiles()
  const failures = result?.items?.filter((item) => 'error' in item).length ?? 0
  const rows = result?.items ?? output.map((_, index) => ({ input: index, output: index }))
  const engine = tool.engine === 'extras' ? extraEngine(tool.id) : tool.engine
  useEffect(() => {
    if (!offline.ready || engine === 'foundation') return
    const prepare = () => {
      if (
        navigator.onLine &&
        !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      ) {
        void requestCache('prepare-engine', engine).catch(() => {
          /* Running the tool can still load assets on demand. */
        })
      }
    }
    const timer = setTimeout(prepare, 350)
    window.addEventListener('online', prepare)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', prepare)
    }
  }, [engine, offline.ready])
  // A cached entry point alone cannot guarantee availability of dynamic imports.
  const selfContained =
    ['audio', 'video', 'calculators', 'text-extras'].includes(engine) ||
    (engine === 'image' && tool.id !== 'image-metadata') ||
    (engine === 'pdf' && !['preview-pdf', 'pdf-to-text', 'pdf-to-image', 'pdf-watermark'].includes(tool.id))
  const packReady = offline.status?.packs.some(
    (pack) => pack.installed && (pack.id === 'all' || (pack.id === 'pdf' && tool.engine === 'pdf')),
  )
  const offlineReady =
    offline.status?.shell &&
    (tool.engine === 'foundation' ||
      packReady ||
      (selfContained && offline.status.prepared?.includes(engine)))

  return (
    <>
      <div className="tool-heading">
        <span className={`tool-icon tool-icon-large tone-${tool.category}`}>
          <ToolIcon id={tool.id} size={48} />
        </span>
        <div className="page-heading">
          <a className="text-link tool-category" href={`#/category/${tool.category}`}>
            {t(categories[tool.category].name)}
          </a>
          <h1>{name(tool)}</h1>
          <p>{t(tool.description)}</p>
          <div className="tool-readiness">
            <Icon name={offlineReady ? 'check' : navigator.onLine ? 'shield' : 'offline'} size={16} />
            <span>
              {t(
                offlineReady
                  ? 'Ready offline'
                  : navigator.onLine
                    ? 'Runs on this device'
                    : 'Some features may need a connection.',
              )}
            </span>
          </div>
        </div>
        <button
          className={`button secondary favorite-tool ${starred ? 'starred' : ''}`}
          aria-label={t('Favorite {tool}', { tool: name(tool) })}
          aria-pressed={starred}
          onClick={() => toggleFavorite(tool.id)}
        >
          <Icon name="star" size={18} />
          <span>{t(starred ? 'Favorited' : 'Favorite')}</span>
        </button>
      </div>
      <div className="tool-layout">
        <form className="panel tool-panel" onSubmit={start}>
          <div className="panel-heading">
            <h2>
              <span aria-hidden="true" className="step-index">
                1
              </span>
              {t('Input')}
            </h2>
            {tool.sample && (
              <button
                className="quiet-button"
                type="button"
                disabled={running || exporting}
                onClick={() => {
                  setOptions({ ...initialOptions(tool.fields), ...tool.sample })
                  setResult(undefined)
                  setError(undefined)
                }}
              >
                {t('Try an example')}
              </button>
            )}
          </div>
          {tool.notice && (
            <p className="tool-notice">
              <Icon name="info" size={18} /> {t(tool.notice)}
            </p>
          )}
          <fieldset disabled={running || exporting} className="form-fields">
            {tool.files && (
              <>
                <input
                  ref={inputRef}
                  type="file"
                  aria-label={t('Choose files')}
                  className="file-input"
                  tabIndex={-1}
                  multiple={tool.files.max !== 1}
                  accept={tool.files.accept}
                  onChange={(event) => {
                    add(Array.from(event.target.files ?? []))
                    event.target.value = ''
                  }}
                />
                <div
                  className={`drop-zone ${dragging ? 'dragging' : ''}`}
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragging(false)
                    add(Array.from(event.dataTransfer.files))
                  }}
                >
                  <span className="tool-icon">
                    <Icon name="upload" size={26} />
                  </span>
                  <div>
                    <strong>{t(tool.files.max === 1 ? 'Drop a file here' : 'Drop files here')}</strong>
                    <p>{tool.inputFormats.map((format) => t(format)).join(', ')}</p>
                  </div>
                  <button
                    className={`button ${needsFiles && !running && !exporting ? 'primary' : 'secondary'}`}
                    type="button"
                    onClick={() => inputRef.current?.click()}
                  >
                    {t('Choose files')}
                  </button>
                </div>
                {tool.files.min > 1 && needsFiles && (
                  <p className="workflow-note">
                    {t('Choose at least {count} files.', { count: tool.files.min })}
                  </p>
                )}
                {state.files.length > 0 && (
                  <button
                    className="quiet-button workspace-source"
                    type="button"
                    onClick={() => setTransfer('pick')}
                  >
                    <Icon name="workspace" size={16} /> {t('Add from workspace')}
                  </button>
                )}
                {files.length > 0 && (
                  <ul className="file-list">
                    {files.map((file, index) => (
                      <li key={`${file.name}-${index}`}>
                        <Icon name="file" size={19} />
                        <span className="file-description">
                          <strong>{file.name}</strong>
                          <small>{size(file.size)}</small>
                        </span>
                        {files.length > 1 && (
                          <>
                            <button
                              type="button"
                              className="icon-button"
                              aria-label={t('Move {file} up', { file: file.name })}
                              disabled={index === 0}
                              onClick={() => move(index, -1)}
                            >
                              <Icon name="up" size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-button"
                              aria-label={t('Move {file} down', { file: file.name })}
                              disabled={index === files.length - 1}
                              onClick={() => move(index, 1)}
                            >
                              <Icon name="down" size={16} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={t('Remove {file}', { file: file.name })}
                          onClick={() => {
                            setFiles((existing) => existing.filter((_, other) => index !== other))
                            setResult(undefined)
                            setError(undefined)
                          }}
                        >
                          <Icon name="close" size={17} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {!resourceIssue && <FilePreview file={files[0]} />}
              </>
            )}
            <div className="control-grid" ref={controls}>
              {tool.fields.map((field) => (
                <FieldControl
                  key={field.id}
                  field={field}
                  options={options}
                  update={(value) => {
                    setOptions((current) => ({ ...current, [field.id]: value }))
                    setResult(undefined)
                    setError(undefined)
                  }}
                />
              ))}
            </div>
          </fieldset>
          {(error || resourceIssue) && (
            <p className="error" role="alert">
              <Icon name="info" size={18} />
              {t(error ?? resourceIssue!)}
            </p>
          )}
          {running && (
            <div className="progress" role="status">
              {progress ? (
                <>
                  <progress value={progress[0]} max={progress[1]} />{' '}
                  <span>{t('{done} / {total} processed', { done: progress[0], total: progress[1] })}</span>
                </>
              ) : (
                <span>{t('Processing…')}</span>
              )}
            </div>
          )}
          <div className="panel-actions tool-actions">
            {running || exporting ? (
              <button
                ref={nextAction}
                className="button primary"
                key="cancel-job"
                type="button"
                onClick={(event) => {
                  event.preventDefault()
                  controller.current?.abort()
                }}
              >
                {t(exporting ? 'Cancel ZIP export' : 'Cancel processing')}
              </button>
            ) : (
              <>
                <button
                  ref={resultReady ? undefined : nextAction}
                  className={`button ${needsFiles || resultReady || resourceIssue ? 'secondary' : 'primary'}`}
                  type="submit"
                  disabled={needsFiles || !!resourceIssue}
                >
                  {t(error ? 'Retry tool' : 'Run tool')} <Icon name="arrow" size={17} />
                </button>
                <button className="button secondary" type="button" onClick={reset}>
                  {t('Clear')}
                </button>
                {!tool.sensitive && (
                  <button
                    className="button secondary"
                    type="button"
                    disabled={needsFiles || !!resourceIssue}
                    onClick={queue}
                  >
                    {t('Add to queue')}
                  </button>
                )}
              </>
            )}
          </div>
          {presets.length > 0 && !running && !exporting && (
            <div className="workspace-actions preset-actions">
              <button className="quiet-button" type="button" onClick={storePreset}>
                {t('Save options')}
              </button>
              {preset && (
                <button className="quiet-button" type="button" onClick={loadPreset}>
                  {t('Apply saved options')}
                </button>
              )}
            </div>
          )}
        </form>
        <section
          className={`panel tool-panel${resultReady ? ' result-ready' : ''}`}
          aria-label={t('Tool output')}
        >
          <div className="panel-heading">
            <h2>
              <span aria-hidden="true" className="step-index">
                {resultReady ? <Icon name="check" size={16} /> : 2}
              </span>
              {t('Output')}
            </h2>
            {result?.text !== undefined && (
              <button className="quiet-button" type="button" onClick={copy}>
                <Icon name="copy" size={16} /> {t('Copy result')}
              </button>
            )}
          </div>
          {result ? (
            <div className="output-content">
              {result.items ? (
                <p className="batch-summary" role="status">
                  {t('Batch review: {done} succeeded · {failed} failed', {
                    done: output.length,
                    failed: failures,
                  })}
                </p>
              ) : (
                <p className="complete" role="status">
                  {t('Processing complete.')}
                </p>
              )}
              {hasFileResults && (
                <div className="workspace-actions">
                  {output.length === 1 ? (
                    <button
                      ref={nextAction}
                      className="button primary"
                      aria-label={t('Download {file}', { file: output[0].name })}
                      onClick={() => download(output[0], output[0].name)}
                    >
                      <Icon name="download" size={17} /> {t('Download')}
                    </button>
                  ) : (
                    <button
                      ref={!exporting ? nextAction : undefined}
                      className={`button ${exporting ? 'secondary' : 'primary'}`}
                      disabled={exporting}
                      onClick={exportAll}
                    >
                      <Icon name="archive" size={17} />{' '}
                      {t(
                        exporting
                          ? 'Creating ZIP…'
                          : failures
                            ? 'Download successful files as ZIP'
                            : 'Download all as ZIP',
                      )}
                    </button>
                  )}
                </div>
              )}
              {result.facts && (
                <dl className="facts">
                  {result.facts.map(([label, value]) => (
                    <div key={label}>
                      <dt>{t(label)}</dt>
                      <dd>{tool.id === 'video-metadata' ? t(value) : value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {(result.tree || result.markdown !== undefined) && (
                <Suspense fallback={<p>{t('Loading preview…')}</p>}>
                  <StructuredOutput key={result.text} tree={result.tree} markup={result.markdown} />
                </Suspense>
              )}
              {result.colors && (
                <div className="swatch-grid">
                  {result.colors.map((code, index) => (
                    <figure key={index}>
                      <span style={{ backgroundColor: code }} />
                      <figcaption>{code}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              {result.text !== undefined && result.markdown === undefined && !result.tree && (
                <textarea
                  className="result-text"
                  aria-label={t('Result text')}
                  readOnly
                  value={result.text}
                  spellCheck={false}
                />
              )}
              {hasFileResults && (
                <>
                  {inputBytes > 0 && (
                    <div className="output-sizes">
                      <dl className="facts">
                        <div>
                          <dt>{t('Input size')}</dt>
                          <dd>{size(inputBytes)}</dd>
                        </div>
                        <div>
                          <dt>{t('Output size')}</dt>
                          <dd>{size(resultBytes ?? 0)}</dd>
                        </div>
                        {compression && (
                          <div>
                            <dt>{t('Size change')}</dt>
                            <dd>
                              {new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' }).format(change)} B
                              (
                              {new Intl.NumberFormat(locale, {
                                style: 'percent',
                                signDisplay: 'exceptZero',
                                maximumFractionDigits: 1,
                              }).format(change / inputBytes)}
                              )
                            </dd>
                          </div>
                        )}
                      </dl>
                      {compression && (
                        <div className="compression-feedback">
                          <p role="status">
                            {t(
                              change > 0
                                ? 'The result is larger than the input.'
                                : change === 0
                                  ? 'The input and output are the same size.'
                                  : 'The result is smaller than the input.',
                            )}
                          </p>
                          <button
                            className="quiet-button"
                            onClick={() => controls.current?.querySelector('select')?.focus()}
                          >
                            {t('Adjust compression')}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <div id="result-preview">
                    <FilePreview file={output[previewIndex]} />
                  </div>
                  <label className="control">
                    <span>{t('Output filename')}</span>
                    <input
                      placeholder={t('Keep generated names')}
                      value={outputName}
                      onChange={(event) => setOutputName(event.target.value)}
                    />
                  </label>
                </>
              )}
              {rows.length > 0 && (
                <ol className="file-list result-files" aria-label={t('File results')}>
                  {rows.map((item, index) => {
                    if ('error' in item)
                      return (
                        <li className="result-row-failed" key={index}>
                          <Icon name="info" size={18} />
                          <span className="file-description">
                            <strong>{files[item.input].name}</strong>
                            <small>
                              {t('Failed')} · {t(item.error)}
                            </small>
                          </span>
                        </li>
                      )
                    const file = output[item.output]
                    return (
                      <li key={index}>
                        <Icon name="file" size={19} />
                        <span className="file-description">
                          {result.items && (
                            <small>
                              {files[item.input].name} · {t('Completed')}
                            </small>
                          )}
                          <strong>{file.name}</strong>
                          <small>
                            {size(file.size)} · {file.type || t('Unknown format')}
                          </small>
                        </span>
                        {output.length > 1 && (
                          <>
                            {hasFilePreview(file) && (
                              <button
                                className="icon-button"
                                aria-pressed={previewIndex === item.output}
                                aria-controls="result-preview"
                                aria-label={t('Preview {file}', { file: file.name })}
                                onClick={() => setPreviewIndex(item.output)}
                              >
                                <Icon name="image" size={18} />
                              </button>
                            )}
                            <button
                              className="icon-button"
                              aria-label={t('Download {file}', { file: file.name })}
                              onClick={() => download(file, file.name)}
                            >
                              <Icon name="download" size={18} />
                            </button>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
              {hasFileResults && (
                <div className="workspace-actions">
                  <button
                    className="button secondary"
                    onClick={() => {
                      workspace.add(output)
                      toast('Files added to the local workspace.')
                    }}
                  >
                    <Icon name="workspace" size={16} />{' '}
                    {t(failures ? 'Save successful files to workspace' : 'Save to workspace')}
                  </button>
                  <button className="button secondary" onClick={() => setTransfer('send')}>
                    {t(failures ? 'Send successful files to tool' : 'Send to tool')}{' '}
                    <Icon name="arrow" size={16} />
                  </button>
                </div>
              )}
              {hasTextResult && (
                <div className="text-download">
                  <label className="control">
                    <span>{t('Output filename')}</span>
                    <input
                      placeholder={t('output')}
                      value={outputName}
                      onChange={(event) => setOutputName(event.target.value)}
                    />
                  </label>
                  <button
                    ref={!hasFileResults ? nextAction : undefined}
                    className={`button ${hasFileResults ? 'secondary' : 'primary'}`}
                    onClick={() =>
                      download(
                        new Blob([result.text!], { type: 'text/plain;charset=utf-8' }),
                        `${outputName.trim() || 'output'}.${result.extension ?? tool.outputExtension ?? 'txt'}`,
                      )
                    }
                  >
                    <Icon name="download" size={17} />
                    {t('Download')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="output-empty">
              <span className="tool-icon">
                <Icon name={running ? 'clock' : 'download'} size={26} />
              </span>
              <p>{t(running ? 'Waiting for processing to finish.' : 'Your result will appear here.')}</p>
            </div>
          )}
        </section>
      </div>
      <details className="panel tool-details">
        <summary>
          <Icon name="info" size={18} /> {t('About this tool')}
        </summary>
        <dl>
          <div>
            <dt>{t('Input')}</dt>
            <dd>{tool.inputFormats.map((format) => t(format)).join(', ')}</dd>
          </div>
          <div>
            <dt>{t('Output')}</dt>
            <dd>{tool.outputFormats.map((format) => t(format)).join(', ')}</dd>
          </div>
          <div>
            <dt>{t('Browser support')}</dt>
            <dd>{t(tool.browser)}</dd>
          </div>
          <div>
            <dt>{t('Validation')}</dt>
            <dd>{t(tool.validation)}</dd>
          </div>
          <div>
            <dt>{t('Limitations')}</dt>
            <dd>{t(tool.limitations)}</dd>
          </div>
          <div>
            <dt>{t('Version')}</dt>
            <dd>
              {tool.version} · {t(tool.status)}
            </dd>
          </div>
        </dl>
      </details>
      {transfer === 'pick' && (
        <PickWorkspaceFiles
          tool={tool}
          limit={
            tool.files?.max === 1
              ? 1
              : Math.max(0, (tool.files?.max ?? Number.MAX_SAFE_INTEGER) - files.length)
          }
          use={add}
          close={() => setTransfer(null)}
        />
      )}
      {transfer === 'send' && (
        <SendFiles source={tool.id} files={renamedFiles()} close={() => setTransfer(null)} />
      )}
    </>
  )
}
