import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { PickWorkspaceFiles, SendFiles } from '../components/WorkspaceTransfer'
import { useWorkspace } from './WorkspaceProvider'
import type { Options } from '../engine/types'
import { FilePreview } from '../components/FilePreview'
import { bundleFiles } from '../engine/export'
import { download } from '../components/download'
import { runTool } from '../engine/runner'
import type { Field, JobResult, Tool } from '../engine/types'
import { fileSize, initialOptions, message, safeName, stem, validateJob } from '../engine/validation'
import { categories } from '../tools/manifests'
import type { FavoriteProps } from './Catalog'
import { Icon } from './icons'

const StructuredOutput = lazy(() => import('../components/StructuredOutput'))

function Control({ field, value, update }: { field: Field; value: string; update: (value: string) => void }) {
  const label = field.label
  if (field.type === 'checkbox') return <label className="check-label"><input type="checkbox" checked={value === 'true'} onChange={event => update(String(event.target.checked))} />{label}</label>
  return <label className={`control ${field.type === 'textarea' ? 'control-wide' : ''}`}>
    <span>{label}</span>
    {field.type === 'textarea' ? <textarea spellCheck={false} placeholder={field.placeholder} value={value} onChange={event => update(event.target.value)} /> :
      field.type === 'select' ? <select value={value} onChange={event => update(event.target.value)}>{field.options?.map(item => {
        const [key, name] = typeof item === 'string' ? [item, item] : item
        return <option key={key} value={key}>{name}</option>
      })}</select> :
      <input type={field.type} value={value} placeholder={field.placeholder} min={field.min} max={field.max} step={field.step} autoComplete={field.type === 'password' ? 'new-password' : 'off'} onChange={event => update(event.target.value)} />}
    {field.help && <small>{field.help}</small>}
  </label>
}

export default function ToolPage({ tool, favorites, toggleFavorite, toast, preset, savePreset }: {
  tool: Tool; toast: (message: string) => void; preset?: Options; savePreset: (options: Options) => void
} & FavoriteProps) {
  const { workspace, state } = useWorkspace()
  const [options, setOptions] = useState(() => initialOptions(tool.fields))
  const [files, setFiles] = useState<File[]>(() => workspace.receive(tool.id))
  const [transfer, setTransfer] = useState<'pick' | 'send' | null>(null)
  const [result, setResult] = useState<JobResult>()
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState<[number, number]>()
  const [dragging, setDragging] = useState(false)
  const [outputName, setOutputName] = useState('')
  const [exporting, setExporting] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    workspace.clearTransfer(tool.id)
    return () => controller.current?.abort()
  }, [workspace, tool.id])
  const starred = favorites.includes(tool.id)
  const add = (chosen: File[]) => {
    if (!chosen.length || controller.current) return
    setFiles(existing => tool.files?.max === 1 ? [chosen[0]] : [...existing, ...chosen])
    setError('')
    setResult(undefined)
  }
  const move = (index: number, direction: number) => {
    setFiles(existing => {
      const moved = [...existing]
      ;[moved[index], moved[index + direction]] = [moved[index + direction], moved[index]]
      return moved
    })
    setResult(undefined)
  }
  const start = async (event: React.FormEvent) => {
    event.preventDefault()
    if (controller.current) return
    setResult(undefined)
    setError('')
    setProgress(undefined)
    setRunning(true)
    const guard = new AbortController()
    controller.current = guard
    try {
      const next = await runTool(tool, { options, files }, guard.signal, (done, total) => setProgress([done, total]))
      setResult(next)
      workspace.record(tool, 'Completed', files.length)
    } catch (failure) {
      if (guard.signal.aborted) toast('Processing canceled.')
      else setError(message(failure))
      workspace.record(tool, guard.signal.aborted ? 'Canceled' : 'Failed', files.length)
    } finally {
      controller.current = null
      setRunning(false)
    }
  }
  const reset = () => {
    setOptions(initialOptions(tool.fields))
    setFiles([])
    setResult(undefined)
    setError('')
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

  const renamedFiles = () => (result?.files ?? []).map((file, index, all) => {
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
      if (!guard.signal.aborted) setError(message(failure))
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
    } catch (error) { setError(message(error)) }
  }
  const presets = tool.sensitive ? [] : tool.fields.filter(field => ['number', 'select', 'checkbox'].includes(field.type))
  const storePreset = () => {
    savePreset(Object.fromEntries(presets.map(field => [field.id, options[field.id] ?? ''])))
    toast('Tool options saved.')
  }
  const loadPreset = () => {
    if (!preset) return
    setOptions(previous => ({ ...previous, ...Object.fromEntries(presets.filter(field => typeof preset[field.id] === 'string').map(field => [field.id, preset[field.id]])) }))
    setResult(undefined)
    setError('')
    toast('Saved options applied.')
  }
  const resultBytes = result?.files?.reduce((sum, file) => sum + file.size, 0)
  const inputBytes = files.reduce((sum, file) => sum + file.size, 0)

  return <>
    <div className="tool-heading">
      <span className={`tool-icon tool-icon-large tone-${tool.category}`}><Icon name={tool.icon} size={29} /></span>
      <div className="page-heading"><a className="text-link tool-category" href={`#/category/${tool.category}`}>{categories[tool.category].name}</a><h1>{tool.name}</h1><p>{tool.description}</p></div>
      <button className={`button secondary favorite-tool ${starred ? 'starred' : ''}`} aria-label={`Favorite ${tool.name}`} aria-pressed={starred} onClick={() => toggleFavorite(tool.id)}><Icon name="star" size={18} /><span>{starred ? 'Favorited' : 'Favorite'}</span></button>
    </div>
    <div className="tool-layout">
      <form className="panel tool-panel" onSubmit={start}>
        <div className="panel-heading"><h2>Input</h2>{tool.sample && <button className="quiet-button" type="button" disabled={running || exporting} onClick={() => { setOptions({ ...initialOptions(tool.fields), ...tool.sample }); setResult(undefined); setError('') }}>Try an example</button>}</div>
        <fieldset disabled={running || exporting} className="form-fields">
          {tool.files && <>
            <input ref={inputRef} type="file" aria-label="Choose files" className="file-input" tabIndex={-1} multiple={tool.files.max !== 1} accept={tool.files.accept} onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = '' }} />
            <div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); add(Array.from(event.dataTransfer.files)) }}>
              <span className="tool-icon"><Icon name="upload" /></span><div><strong>Drop {tool.files.max === 1 ? 'a file' : 'files'} here</strong><p>{tool.inputFormats.join(', ')}</p></div>
              <button className="button secondary" type="button" onClick={() => inputRef.current?.click()}>Choose files</button>
            </div>
            {state.files.length > 0 && <button className="quiet-button workspace-source" type="button" onClick={() => setTransfer('pick')}><Icon name="workspace" size={16} /> Add from workspace</button>}
            {files.length > 0 && <ul className="file-list">{files.map((file, index) => <li key={`${file.name}-${index}`}>
              <Icon name="file" size={19} /><span className="file-description"><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span>
              {files.length > 1 && <><button type="button" className="icon-button" aria-label={`Move ${file.name} up`} disabled={index === 0} onClick={() => move(index, -1)}><Icon name="up" size={16} /></button><button type="button" className="icon-button" aria-label={`Move ${file.name} down`} disabled={index === files.length - 1} onClick={() => move(index, 1)}><Icon name="down" size={16} /></button></>}
              <button type="button" className="icon-button" aria-label={`Remove ${file.name}`} onClick={() => { setFiles(existing => existing.filter((_, other) => index !== other)); setResult(undefined) }}><Icon name="close" size={17} /></button>
            </li>)}</ul>}
            <FilePreview file={files[0]} />
          </>}
          <div className="control-grid">{tool.fields.map(field => <Control key={field.id} field={field} value={options[field.id] ?? ''} update={value => { setOptions(current => ({ ...current, [field.id]: value })); setResult(undefined); setError('') }} />)}</div>
        </fieldset>
        {error && <p className="error" role="alert"><Icon name="info" size={18} />{error}</p>}
        {running && <div className="progress" role="status">{progress ? <><progress value={progress[0]} max={progress[1]} /> <span>{progress[0]} / {progress[1]} processed</span></> : <span>Processing…</span>}</div>}
        <div className="panel-actions">
          {running || exporting ? <button className="button secondary" key="cancel-job" type="button" onClick={event => { event.preventDefault(); controller.current?.abort() }}>{exporting ? 'Cancel ZIP export' : 'Cancel processing'}</button> : <><button className="button primary" type="submit">{error ? 'Retry tool' : 'Run tool'} <Icon name="arrow" size={17} /></button><button className="button secondary" type="button" onClick={reset}>Clear</button>
          {!tool.sensitive && <button className="button secondary" type="button" onClick={queue}>Add to queue</button>}</>}
        </div>
        {presets.length > 0 && !running && !exporting && <div className="workspace-actions preset-actions"><button className="quiet-button" type="button" onClick={storePreset}>Save options</button>{preset && <button className="quiet-button" type="button" onClick={loadPreset}>Apply saved options</button>}</div>}
      </form>
      <section className="panel tool-panel" aria-label="Tool output">
        <div className="panel-heading"><h2>Output</h2>{result?.text !== undefined && <button className="quiet-button" type="button" onClick={copy}><Icon name="copy" size={16} /> Copy result</button>}</div>
        {result ? <div className="output-content">
          <p className="sr-only" role="status">Processing complete.</p>
          {result.facts && <dl className="facts">{result.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
          {(result.tree || result.markdown !== undefined) && <Suspense fallback={<p>Loading preview…</p>}><StructuredOutput key={result.text} tree={result.tree} markup={result.markdown} /></Suspense>}
          {result.colors && <div className="swatch-grid">{result.colors.map((code, index) => <figure key={index}><span style={{ backgroundColor: code }} /><figcaption>{code}</figcaption></figure>)}</div>}
          {result.text !== undefined && result.markdown === undefined && !result.tree && <textarea className="result-text" aria-label="Result text" readOnly value={result.text} spellCheck={false} />}
          {result.files && <>
            <FilePreview file={result.files[0]} />
            {inputBytes > 0 && <p className="size-summary">Input {fileSize(inputBytes)} <Icon name="arrow" size={14} /> Output {fileSize(resultBytes ?? 0)}</p>}
            <label className="control"><span>Output filename</span><input placeholder="Keep generated names" value={outputName} onChange={event => setOutputName(event.target.value)} /></label>
            <ul className="file-list result-files">{renamedFiles().map((file, index) => <li key={`${file.name}-${index}`}><Icon name="file" size={19} /><span className="file-description"><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span><button className="icon-button" aria-label={`Download ${file.name}`} onClick={() => download(file, file.name)}><Icon name="download" size={18} /></button></li>)}</ul>
            <div className="workspace-actions"><button className="button secondary" onClick={() => { workspace.add(renamedFiles()); toast('Files added to the local workspace.') }}><Icon name="workspace" size={16} /> Save to workspace</button><button className="button secondary" onClick={() => setTransfer('send')}>Send to tool <Icon name="arrow" size={16} /></button></div>
            {result.files.length > 1 && <button className="button secondary" disabled={exporting} onClick={exportAll}><Icon name="archive" size={17} />{exporting ? 'Creating ZIP…' : 'Download all as ZIP'}</button>}
          </>}
          {result.text !== undefined && <div className="text-download"><label className="control"><span>Output filename</span><input placeholder="output" value={outputName} onChange={event => setOutputName(event.target.value)} /></label><button className="button secondary" onClick={() => download(new Blob([result.text!], { type: 'text/plain;charset=utf-8' }), `${outputName.trim() || 'output'}.${result.extension ?? tool.outputExtension ?? 'txt'}`)}><Icon name="download" size={17} />Download</button></div>}
        </div> : <div className="output-empty"><span className="tool-icon"><Icon name="file" /></span><p>{running ? 'Waiting for processing to finish.' : 'Your result will appear here.'}</p></div>}
      </section>
    </div>
    <details className="panel tool-details"><summary><Icon name="info" size={18} /> About this tool</summary><dl>
      <div><dt>Input</dt><dd>{tool.inputFormats.join(', ')}</dd></div><div><dt>Output</dt><dd>{tool.outputFormats.join(', ')}</dd></div>
      <div><dt>Browser support</dt><dd>{tool.browser}</dd></div><div><dt>Validation</dt><dd>{tool.validation}</dd></div><div><dt>Limitations</dt><dd>{tool.limitations}</dd></div>
      <div><dt>Version</dt><dd>{tool.version} · {tool.status}</dd></div>
    </dl></details>
    {transfer === 'pick' && <PickWorkspaceFiles tool={tool} limit={tool.files?.max === 1 ? 1 : Math.max(0, (tool.files?.max ?? Number.MAX_SAFE_INTEGER) - files.length)} use={add} close={() => setTransfer(null)} />}
    {transfer === 'send' && <SendFiles source={tool.id} files={renamedFiles()} close={() => setTransfer(null)} />}
  </>
}
