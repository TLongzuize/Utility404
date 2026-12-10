import { useLanguage } from './LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { download } from '../components/download'
import { FieldControl } from '../components/FieldControl'
import { PickWorkspaceFiles, SendFiles } from '../components/WorkspaceTransfer'
import { bundleFiles } from '../engine/export'
import { fileSize, initialOptions, message, safeName } from '../engine/validation'
import { configFields, describeWorkflowIssue, executeWorkflow, inspectWorkflow, parseWorkflow, workflow, workflowPresets, workflowTools, type Workflow, type WorkflowInput } from '../engine/workflow'
import { toolsById } from '../tools/registry'
import { categories } from '../tools/manifests'
import { Icon } from './icons'
import { useWorkspace } from './WorkspaceProvider'

const savedKey = 'utility404.workflows'

function loadSaved(): Workflow[] {
  try {
    const input: unknown = JSON.parse(localStorage.getItem(savedKey) ?? '[]')
    return Array.isArray(input) ? input.map(parseWorkflow) : []
  } catch { return [] }
}

export default function WorkflowPage({ toast }: { toast: (message: string) => void }) {
  const { t } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [definition, setDefinition] = useState(() => workflow())
  const [saved, setSaved] = useState(loadSaved)
  const [selection, setSelection] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('')
  const [result, setResult] = useState<WorkflowInput>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ step: number; total: number; units?: [number, number] }>()
  const [dialog, setDialog] = useState<'pick' | 'send' | null>(null)
  const controller = useRef<AbortController | null>(null)
  const importPicker = useRef<HTMLInputElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const issue = inspectWorkflow(definition, files.length || undefined)
  const structure = issue ? describeWorkflowIssue(issue) : ''
  const first = toolsById.get(definition.steps[0]?.tool)
  const update = (transform: (value: Workflow) => Workflow) => {
    setDefinition(transform)
    setResult(undefined)
    setError('')
  }
  const choose = (next: Workflow) => {
    update(() => ({ ...next, steps: next.steps.map(step => ({ ...step, options: { ...step.options } })) }))
  }
  const move = (index: number, direction: number) => update(current => {
    const steps = [...current.steps]
    const other = index + direction
    const moved = steps[index]
    steps[index] = steps[other]
    steps[other] = moved
    return { ...current, steps }
  })
  const add = () => {
    if (!selection) return
    update(current => ({ ...current, steps: [...current.steps, { tool: selection, options: {} }] }))
    setSelection('')
  }
  const importFile = async (file?: File) => {
    if (!file) return
    try { choose(parseWorkflow(JSON.parse(await file.text()))); toast('Workflow imported.') }
    catch (failure) { setError(message(failure)) }
  }
  const exportFile = () => {
    try {
      const validated = parseWorkflow(definition)
      download(new Blob([JSON.stringify(validated, null, 2)], { type: 'application/json' }), `${safeName(validated.name)}.utility404.json`)
    } catch (failure) { setError(message(failure)) }
  }
  const store = (next: Workflow[]) => {
    localStorage.setItem(savedKey, JSON.stringify(next))
    setSaved(next)
  }
  const save = () => {
    try {
      const validated = parseWorkflow(definition)
      store([...saved.filter(item => item.name !== validated.name), validated])
      toast('Workflow definition saved locally.')
    } catch (failure) { setError(message(failure)) }
  }
  const run = async () => {
    if (!first || issue || controller.current) return
    const guard = new AbortController()
    controller.current = guard
    setBusy(true)
    setError('')
    setResult(undefined)
    setProgress(undefined)
    try {
      const input: WorkflowInput = first.files ? { kind: 'files', files } : { kind: 'text', text }
      setResult(await executeWorkflow(definition, input, guard.signal, setProgress))
      toast('Workflow completed.')
    } catch (failure) {
      if (guard.signal.aborted) toast('Workflow canceled.')
      else setError(message(failure))
    } finally {
      controller.current = null
      setBusy(false)
    }
  }
  const exportResults = async () => {
    if (result?.kind !== 'files' || controller.current) return
    const guard = new AbortController()
    controller.current = guard
    setBusy(true)
    setProgress(undefined)
    try { download(await bundleFiles(result.files, guard.signal), `${safeName(definition.name)}.zip`) }
    catch (failure) { if (!guard.signal.aborted) setError(message(failure)) }
    finally { controller.current = null; setBusy(false) }
  }
  const outputFileCount = result?.kind === 'files' ? result.files.length : 0

  return <>
    <div className="page-heading"><h1>{t('Workflow Builder')}</h1><p>Chain compatible tools and process a batch in one run.</p></div>
    <div className="workflow-layout">
      <div>
        <section className="panel workflow-panel" aria-label="Workflow steps">
          <div className="section-heading"><div><h2>{t('Workflow steps')}</h2><p>Steps run from top to bottom.</p></div><span className="tool-icon tone-developer"><Icon name="workflow" /></span></div>
          <fieldset disabled={busy} className="form-fields">
            <label className="control"><span>{t('Workflow name')}</span><input value={definition.name} onChange={event => { const name = event.target.value; update(current => ({ ...current, name })) }} /></label>
            <div className="workflow-steps">
              {definition.steps.map((entry, index) => {
                const tool = toolsById.get(entry.tool)!
                const options = { ...initialOptions(tool.fields), ...entry.options }
                const invalid = issue?.index === index
                return <article className={`workflow-step${invalid ? ' workflow-step-invalid' : ''}`} aria-describedby={invalid ? 'workflow-validation' : undefined} key={`${entry.tool}-${index}`}>
                  <div className="workflow-step-head"><span className="step-index">{index + 1}</span><div><h3>{tool.name}</h3><p>{tool.inputFormats.join(' / ')} <Icon name="arrow" size={13} /> {tool.outputFormats.join(' / ')}</p></div>
                    <div className="workflow-step-actions">
                      <button className="icon-button" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><Icon name="up" size={17} /></button>
                      <button className="icon-button" aria-label={`Move step ${index + 1} down`} disabled={index === definition.steps.length - 1} onClick={() => move(index, 1)}><Icon name="down" size={17} /></button>
                      <button className="icon-button" aria-label={`Remove step ${index + 1}`} onClick={() => update(current => ({ ...current, steps: current.steps.filter((_, other) => index !== other) }))}><Icon name="trash" size={17} /></button>
                    </div>
                  </div>
                  <div className="control-grid">{configFields(entry.tool).map(field => <FieldControl key={field.id} field={field} value={options[field.id] ?? ''} update={value => update(current => ({
                    ...current, steps: current.steps.map((step, other) => index === other ? { ...step, options: { ...step.options, [field.id]: value } } : step),
                  }))} />)}</div>
                </article>
              })}
            </div>
            <div className="workspace-actions workflow-picker"><label className="control"><span>{t('Choose a step')}</span><select value={selection} onChange={event => setSelection(event.target.value)}><option value="">Select a compatible tool</option>
              {Object.entries(categories).map(([category, group]) => {
                const matches = workflowTools.filter(tool => tool.category === category)
                return matches.length ? <optgroup key={category} label={group.name}>{matches.map(tool => <option key={tool.id} value={tool.id}>{tool.name}</option>)}</optgroup> : null
              })}
            </select></label><button className="button primary" disabled={!selection} onClick={add}><Icon name="plus" size={17} /> {t('Add step')}</button></div>
            <p id="workflow-validation" className={structure && definition.steps.length ? 'error' : 'workflow-note'} role="status">{structure || 'The selected steps can run in this order.'}</p>
            <div className="workspace-actions workflow-file-actions">
              <input ref={importPicker} type="file" className="file-input" tabIndex={-1} accept=".json,application/json" aria-label="Import workflow file" onChange={event => { void importFile(event.target.files?.[0]); event.target.value = '' }} />
              <button className="button secondary" onClick={() => importPicker.current?.click()}><Icon name="upload" size={16} /> Import JSON</button>
              <button className="button secondary" disabled={!definition.steps.length} onClick={exportFile}><Icon name="download" size={16} /> Export JSON</button>
              <button className="button secondary" disabled={!definition.steps.length} onClick={save}>Save workflow locally</button>
            </div>
          </fieldset>
        </section>
        <section className="panel workflow-presets">
          <h2>{t('Presets')}</h2><div className="workflow-preset-list">{workflowPresets.map(preset => <button className="button secondary" disabled={busy} key={preset.name} onClick={() => choose(preset)}>{preset.name}</button>)}</div>
          {saved.length > 0 && <><h2>{t('Saved workflows')}</h2><ul className="file-list">{saved.map(item => <li key={item.name}><button className="quiet-button" onClick={() => choose(item)} disabled={busy}>{item.name}</button><button className="icon-button" aria-label={`Delete workflow ${item.name}`} disabled={busy} onClick={() => { try { store(saved.filter(other => other.name !== item.name)) } catch (failure) { setError(message(failure)) } }}><Icon name="trash" size={17} /></button></li>)}</ul></>}
        </section>
      </div>
      <section className="panel workflow-input">
        <div className="panel-heading"><h2>{t('Run workflow')}</h2><Icon name="shield" size={19} /></div>
        {!first ? <p className="workflow-note">Add steps to configure an input.</p> : first.files ? <>
          <input ref={filePicker} type="file" className="file-input" tabIndex={-1} multiple aria-label="Choose workflow files" accept={first.files.accept} onChange={event => {
            setFiles(Array.from(event.target.files ?? [])); setResult(undefined); event.target.value = ''
          }} />
          <div className="workspace-actions"><button className="button secondary" disabled={busy} onClick={() => filePicker.current?.click()}><Icon name="upload" size={17} /> {t('Choose files')}</button>{state.files.length > 0 && <button className="button secondary" disabled={busy} onClick={() => setDialog('pick')}>From workspace</button>}</div>
          {files.length > 0 && <ul className="file-list">{files.map((file, index) => <li key={index}><Icon name="file" size={17} /><span className="file-description"><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span><button className="icon-button" aria-label={`Remove workflow file ${file.name}`} disabled={busy} onClick={() => { setFiles(previous => previous.filter((_, other) => index !== other)); setResult(undefined) }}><Icon name="close" size={16} /></button></li>)}</ul>}
        </> : <label className="control"><span>Workflow input text</span><textarea disabled={busy} value={text} onChange={event => { setText(event.target.value); setResult(undefined) }} /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        {busy && <div className="progress" role="status">{progress ? <><progress value={progress.step - 1} max={progress.total} /><span>Step {progress.step} of {progress.total}{progress.units ? ` · ${progress.units.join('/')} processed` : ''}</span></> : <span>Preparing…</span>}</div>}
        <div className="panel-actions">{busy ? <button className="button secondary" onClick={() => controller.current?.abort()}>Cancel workflow</button> :
          <button className="button primary" disabled={!!structure || (!!first?.files && !files.length)} onClick={run}>{t('Run workflow')} <Icon name="arrow" size={17} /></button>}</div>
        {result && <div className="workflow-result"><h2>Result</h2>{result.kind === 'text' ? <>
          <textarea className="result-text" aria-label="Workflow result text" value={result.text} readOnly />
          <button className="button secondary" onClick={() => download(new Blob([result.text], { type: 'text/plain' }), `${safeName(definition.name)}.${toolsById.get(definition.steps.at(-1)!.tool)?.outputExtension ?? 'txt'}`)}>Download result</button>
        </> : <>
          <ul className="file-list">{result.files.map((file, index) => <li key={index}><span className="file-description"><strong>{file.name}</strong><small>{fileSize(file.size)}</small></span><button className="icon-button" aria-label={`Download ${file.name}`} onClick={() => download(file, file.name)}><Icon name="download" size={17} /></button></li>)}</ul>
          <div className="workspace-actions"><button className="button secondary" onClick={() => { workspace.add(result.files); toast('Workflow results added to workspace.') }}>{t('Save to workspace')}</button><button className="button secondary" onClick={() => setDialog('send')}>{t('Send to tool')}</button>
            {outputFileCount > 1 && <button className="button secondary" disabled={busy} onClick={exportResults}>{t('Download all as ZIP')}</button>}</div>
        </>}</div>}
      </section>
    </div>
    {dialog === 'pick' && first && <PickWorkspaceFiles tool={first} limit={Number.MAX_SAFE_INTEGER} use={selected => { setFiles(selected); setResult(undefined) }} close={() => setDialog(null)} />}
    {dialog === 'send' && result?.kind === 'files' && <SendFiles files={result.files} close={() => setDialog(null)} />}
  </>
}
