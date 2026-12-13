import { lazy, Suspense } from 'react'
import { editOrder } from './workflow-editor'
import { ConfirmDialog, type Confirmation } from '../components/ConfirmDialog'
import { useLanguage } from './LanguageProvider'
import { useEffect, useRef, useState } from 'react'
import { download } from '../components/download'
import { FieldControl } from '../components/FieldControl'
import { PickWorkspaceFiles, SendFiles } from '../components/WorkspaceTransfer'
import { bundleFiles } from '../engine/export'
import { initialOptions, safeName } from '../engine/validation'
import {
  configFields,
  editStepOption,
  executeWorkflow,
  inspectWorkflow,
  parseWorkflow,
  workflow,
  workflowPresets,
  workflowTools,
  workflowIssueMessage,
  type Workflow,
  type WorkflowInput,
} from '../engine/workflow'
import { normalizeSearch, toolsById } from '../tools/registry'
import { categories } from '../tools/manifests'
import { Icon, ToolIcon } from './icons'
import { useWorkspace } from './WorkspaceProvider'

import { readWorkflowStorage, subscribeToWorkflows, updateSavedWorkflow } from '../engine/workflow-storage'
import { messageDetail, type UserMessage } from '../engine/messages'
import { supportsFile } from '../engine/workspace'
import { presetDetails, workflowExample } from './workflow-examples'

const FinishWithExtension = lazy(() => import('../extensions/Finish'))
function loadSaved(): Workflow[] {
  try {
    return readWorkflowStorage().flatMap((entry) => {
      try {
        return [parseWorkflow(entry)]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

export default function WorkflowPage({ toast }: { toast: (message: string) => void }) {
  const { t, size, name } = useLanguage()
  const { workspace, state } = useWorkspace()
  const [definition, setDefinition] = useState(() => workflow(t('Untitled workflow')))
  const [saved, setSaved] = useState(loadSaved)
  const [selection, setSelection] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState('')
  const [result, setResult] = useState<WorkflowInput>()
  const [error, setError] = useState<UserMessage>()
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ step: number; total: number; units?: [number, number] }>()
  const [dialog, setDialog] = useState<'pick' | 'send' | null>(null)
  const controller = useRef<AbortController | null>(null)
  const importPicker = useRef<HTMLInputElement>(null)
  const filePicker = useRef<HTMLInputElement>(null)
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => subscribeToWorkflows(() => setSaved(loadSaved())), [])

  const issue = inspectWorkflow(definition, files.length || undefined)
  const first = toolsById.get(definition.steps[0]?.tool)
  const rejected = first?.files && files.find((file) => !supportsFile(first, file))
  const structure = issue
    ? t(workflowIssueMessage(issue))
    : rejected
      ? t('{file} is incompatible with the first step. Choose a supported input format.', {
          file: rejected.name,
        })
      : ''
  const update = (transform: (value: Workflow) => Workflow) => {
    setDefinition(transform)
    setResult(undefined)
    setError(undefined)
  }
  const choose = (next: Workflow) => {
    update(() => ({ ...next, steps: next.steps.map((step) => ({ ...step, options: { ...step.options } })) }))
  }
  const choosePreset = (preset: Workflow) => choose({ ...preset, name: t(preset.name) })
  const move = (index: number, direction: number) => update((current) => editOrder(current, index, direction))
  const add = () => {
    if (!selection) return
    update((current) => ({ ...current, steps: [...current.steps, { tool: selection, options: {} }] }))
    setSelection('')
  }
  const importFile = async (file?: File) => {
    if (!file) return
    try {
      choose(parseWorkflow(JSON.parse(await file.text())))
      toast('Workflow imported.')
    } catch (failure) {
      setError(
        failure instanceof SyntaxError
          ? { key: 'Choose a valid workflow JSON file.' }
          : messageDetail(failure),
      )
    }
  }
  const exportFile = () => {
    try {
      const validated = parseWorkflow(definition)
      download(
        new Blob([JSON.stringify(validated, null, 2)], { type: 'application/json' }),
        `${safeName(validated.name)}.utility404.json`,
      )
    } catch (failure) {
      setError(messageDetail(failure))
    }
  }
  const save = async () => {
    try {
      const validated = parseWorkflow(definition)
      await updateSavedWorkflow(validated.name, validated)
      setSaved(loadSaved())
      toast('Workflow definition saved locally.')
    } catch (failure) {
      setError(messageDetail(failure))
    }
  }
  const remove = async (name: string) => {
    await updateSavedWorkflow(name)
    setSaved(loadSaved())
  }
  const run = async () => {
    if (!first || structure || controller.current) return
    const guard = new AbortController()
    controller.current = guard
    setBusy(true)
    setError(undefined)
    setResult(undefined)
    setProgress(undefined)
    try {
      const input: WorkflowInput = first.files ? { kind: 'files', files } : { kind: 'text', text }
      setResult(await executeWorkflow(definition, input, guard.signal, setProgress))
      toast('Workflow completed.')
    } catch (failure) {
      if (guard.signal.aborted) toast('Workflow canceled.')
      else setError(messageDetail(failure))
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
    try {
      download(await bundleFiles(result.files, guard.signal), `${safeName(definition.name)}.zip`)
    } catch (failure) {
      if (!guard.signal.aborted) setError(messageDetail(failure))
    } finally {
      controller.current = null
      setBusy(false)
    }
  }
  const outputFileCount = result?.kind === 'files' ? result.files.length : 0
  const useSample = async (preset: Workflow, kind: 'image' | 'archive' | 'text') => {
    try {
      const sample = await workflowExample(kind)
      choosePreset(preset)
      setFiles(sample.files)
      setText(sample.text)
      actionPanel.current?.focus()
    } catch (failure) {
      setError(messageDetail(failure))
    }
  }
  const actionPanel = useRef<HTMLElement>(null)
  const editor = useRef<HTMLElement>(null)
  const library = useRef<HTMLElement>(null)
  const [confirmation, confirm] = useState<Confirmation>()
  const [filter, setFilter] = useState('')
  const stepChoices = (query = '') =>
    Object.entries(categories).map(([category, group]) => {
      const matches = workflowTools.filter(
        (tool) =>
          tool.category === category &&
          normalizeSearch(tool.name + ' ' + name(tool) + ' ' + tool.id).includes(normalizeSearch(query)),
      )
      return matches.length ? (
        <optgroup key={category} label={t(group.name)}>
          {matches.map((tool) => (
            <option key={tool.id} value={tool.id}>
              {name(tool)}
            </option>
          ))}
        </optgroup>
      ) : null
    })
  const runControls = (
    <div className="workspace-actions workflow-run-actions">
      {first?.files && (
        <>
          <button className="button secondary" disabled={busy} onClick={() => filePicker.current?.click()}>
            <Icon name="upload" size={17} /> {t('Choose files')}
          </button>
          {state.files.length > 0 && (
            <button className="button secondary" disabled={busy} onClick={() => setDialog('pick')}>
              {t('From workspace')}
            </button>
          )}
        </>
      )}
      {busy ? (
        <button className="button secondary" onClick={() => controller.current?.abort()}>
          {t('Cancel workflow')}
        </button>
      ) : (
        <button
          className="button primary"
          aria-describedby="workflow-validation"
          disabled={!!structure || (!!first?.files && !files.length)}
          onClick={run}
        >
          {t('Run workflow')} <Icon name="arrow" size={17} />
        </button>
      )}
    </div>
  )

  return (
    <>
      <div className="page-heading row-heading">
        <h1>{t('Workflow Builder')}</h1>
        <button className="button secondary" onClick={() => library.current?.focus()}>
          <Icon name="grid" size={16} />
          {t('Jump to presets')}
        </button>
      </div>
      {confirmation && <ConfirmDialog confirmation={confirmation} close={() => confirm(undefined)} />}
      <div className="workflow-layout">
        <section
          className="panel workflow-input"
          ref={actionPanel}
          tabIndex={-1}
          aria-label={t('Workflow actions')}
        >
          <div className="panel-heading">
            <h2>
              <Icon name="workflow" size={19} /> {t('Run workflow')}
            </h2>
            <button className="quiet-button" onClick={() => editor.current?.focus()}>
              {t('Jump to steps')} <Icon name="down" size={15} />
            </button>
          </div>
          {first && (
            <ol className="step-map">
              {definition.steps.map((entry, index) => (
                <li key={index}>
                  <button
                    className="quiet-button"
                    data-invalid={issue?.index === index}
                    onClick={() =>
                      editor.current?.querySelectorAll<HTMLElement>('.workflow-step')[index]?.focus()
                    }
                  >
                    <ToolIcon id={entry.tool} size={22} />
                    {index + 1} · {name(toolsById.get(entry.tool)!)}
                  </button>
                  {index < definition.steps.length - 1 && <Icon name="arrow" size={14} />}
                </li>
              ))}
            </ol>
          )}
          {(!first || first.files) && runControls}
          <p
            id="workflow-validation"
            className={structure && definition.steps.length ? 'error' : 'workflow-note'}
            role="status"
          >
            {structure ||
              (first?.files && !files.length
                ? t('Choose input files to run these steps.')
                : t('The selected steps can run in this order.'))}
          </p>
          {first?.files ? (
            <>
              <input
                ref={filePicker}
                type="file"
                className="file-input"
                tabIndex={-1}
                multiple
                aria-label={t('Choose workflow files')}
                accept={first.files.accept}
                onChange={(event) => {
                  setFiles(Array.from(event.target.files ?? []))
                  setResult(undefined)
                  setError(undefined)
                  event.target.value = ''
                }}
              />
              {files.length > 0 && (
                <ul className="file-list">
                  {files.map((file, index) => (
                    <li key={index}>
                      <Icon name="file" size={17} />
                      <span className="file-description">
                        <strong>{file.name}</strong>
                        <small>{size(file.size)}</small>
                      </span>
                      <button
                        className="icon-button"
                        aria-label={t('Remove workflow file {file}', { file: file.name })}
                        disabled={busy}
                        onClick={() => {
                          setFiles((previous) => previous.filter((_, other) => index !== other))
                          setResult(undefined)
                        }}
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            first && (
              <label className="control">
                <span>{t('Workflow input text')}</span>
                <textarea
                  disabled={busy}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value)
                    setResult(undefined)
                  }}
                />
              </label>
            )
          )}
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          {busy && (
            <div className="progress" role="status">
              {progress ? (
                <>
                  <progress value={progress.step - 1} max={progress.total} />
                  <span>
                    {t('Step {step} of {total}', { step: progress.step, total: progress.total })}
                    {progress.units && (
                      <>
                        {' '}
                        ·{' '}
                        {t('{done} / {total} processed', {
                          done: progress.units[0],
                          total: progress.units[1],
                        })}
                      </>
                    )}
                  </span>
                </>
              ) : (
                <span>{t('Preparing…')}</span>
              )}
            </div>
          )}
          {first && !first.files && runControls}
          {result && (
            <div className="workflow-result">
              <h2>{t('Result')}</h2>
              {result.kind === 'text' ? (
                <>
                  <textarea
                    className="result-text"
                    aria-label={t('Workflow result text')}
                    value={result.text}
                    readOnly
                  />
                  <button
                    className="button primary"
                    onClick={() =>
                      download(
                        new Blob([result.text], { type: 'text/plain' }),
                        `${safeName(definition.name)}.${toolsById.get(definition.steps.at(-1)!.tool)?.outputExtension ?? 'txt'}`,
                      )
                    }
                  >
                    {t('Download result')}
                  </button>
                  <Suspense fallback={null}>
                    <FinishWithExtension text={result.text} />
                  </Suspense>
                </>
              ) : (
                <>
                  <ul className="file-list">
                    {result.files.map((file, index) => (
                      <li key={index}>
                        <span className="file-description">
                          <strong>{file.name}</strong>
                          <small>{size(file.size)}</small>
                        </span>
                        <button
                          className="icon-button"
                          aria-label={t('Download {file}', { file: file.name })}
                          onClick={() => download(file, file.name)}
                        >
                          <Icon name="download" size={17} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="workspace-actions">
                    <button
                      className="button secondary"
                      onClick={() => {
                        workspace.add(result.files)
                        toast('Workflow results added to workspace.')
                      }}
                    >
                      {t('Save to workspace')}
                    </button>
                    <button className="button secondary" onClick={() => setDialog('send')}>
                      {t('Send to tool')}
                    </button>
                    {outputFileCount > 1 && (
                      <button className="button secondary" disabled={busy} onClick={exportResults}>
                        {t('Download all as ZIP')}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </section>
        <section className="panel workflow-panel" ref={editor} tabIndex={-1} aria-label={t('Workflow steps')}>
          <div className="section-heading">
            <div>
              <h2>{t('Workflow steps')}</h2>
              <p>{t('Steps run from top to bottom.')}</p>
            </div>
            <span className="tool-icon tone-developer">
              <Icon name="workflow" />
            </span>
          </div>
          <fieldset disabled={busy} className="form-fields">
            <label className="control">
              <span>{t('Workflow name')}</span>
              <input
                value={definition.name}
                onChange={(event) => {
                  const name = event.target.value
                  update((current) => ({ ...current, name }))
                }}
              />
            </label>
            <div className="workflow-steps">
              {definition.steps.map((entry, index) => {
                const tool = toolsById.get(entry.tool)!
                const options = { ...initialOptions(tool.fields), ...entry.options }
                const invalid = issue?.index === index
                return (
                  <article
                    tabIndex={-1}
                    className={`workflow-step${invalid ? ' workflow-step-invalid' : ''}`}
                    aria-describedby={invalid ? 'workflow-validation' : undefined}
                    key={`${entry.tool}-${index}`}
                  >
                    <div className="workflow-step-head">
                      <span className="step-index">{index + 1}</span>
                      <div>
                        <h3>
                          <ToolIcon id={tool.id} size={24} />
                          {name(tool)}
                        </h3>
                        <p>
                          {tool.inputFormats.map((format) => t(format)).join(' / ')}{' '}
                          <Icon name="arrow" size={13} />{' '}
                          {tool.outputFormats.map((format) => t(format)).join(' / ')}
                        </p>
                      </div>
                      <div className="workflow-step-actions">
                        <button
                          className="icon-button"
                          title={t('workflow.duplicate')}
                          aria-label={t('workflow.duplicate') + ' ' + (index + 1)}
                          onClick={() => move(index, 0)}
                        >
                          <Icon name="copy" size={17} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={t('Move step {index} up', { index: index + 1 })}
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <Icon name="up" size={17} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={t('Move step {index} down', { index: index + 1 })}
                          disabled={index === definition.steps.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          <Icon name="down" size={17} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={t('Remove step {index}', { index: index + 1 })}
                          onClick={() =>
                            update((current) => ({
                              ...current,
                              steps: current.steps.filter((_, other) => index !== other),
                            }))
                          }
                        >
                          <Icon name="trash" size={17} />
                        </button>
                      </div>
                    </div>
                    <details className="replace-step">
                      <summary>{t('Change tool')}</summary>
                      <label className="control">
                        <span>{t('Replace step {index}', { index: index + 1 })}</span>
                        <select
                          value={entry.tool}
                          onChange={(event) => {
                            const tool = event.target.value
                            update((current) => ({
                              ...current,
                              steps: current.steps.map((step, other) =>
                                index === other ? { tool, options: {} } : step,
                              ),
                            }))
                            requestAnimationFrame(() =>
                              editor.current?.querySelectorAll<HTMLElement>('.workflow-step')[index]?.focus(),
                            )
                          }}
                        >
                          {stepChoices()}
                        </select>
                      </label>
                    </details>
                    <div className="control-grid">
                      {configFields(entry.tool).map((field) => (
                        <FieldControl
                          key={field.id}
                          field={field}
                          options={options}
                          update={(value) =>
                            update((current) => ({
                              ...current,
                              steps: current.steps.map((step, other) =>
                                index === other ? editStepOption(step, field.id, value) : step,
                              ),
                            }))
                          }
                        />
                      ))}
                    </div>
                  </article>
                )
              })}
            </div>
            <label className="control">
              {t('workflow.find')}
              <input
                type="search"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value)
                  setSelection('')
                }}
              />
            </label>
            <div className="workspace-actions workflow-picker">
              <label className="control">
                <span>{t('Choose a step')}</span>
                <select value={selection} onChange={(event) => setSelection(event.target.value)}>
                  <option value="">{t('Select a compatible tool')}</option>
                  {stepChoices(filter)}
                </select>
              </label>
              <button className="button primary" disabled={!selection} onClick={add}>
                <Icon name="plus" size={17} /> {t('Add step')}
              </button>
            </div>
            {first && (
              <button className="quiet-button review-run" onClick={() => actionPanel.current?.focus()}>
                <Icon name="up" size={16} />
                {t('Review and run')}
              </button>
            )}
            <div className="workspace-actions workflow-file-actions">
              <input
                ref={importPicker}
                type="file"
                className="file-input"
                tabIndex={-1}
                accept=".json,application/json"
                aria-label={t('Import workflow file')}
                onChange={(event) => {
                  void importFile(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <button className="button secondary" onClick={() => importPicker.current?.click()}>
                <Icon name="upload" size={16} /> {t('Import JSON')}
              </button>
              <button className="button secondary" disabled={!definition.steps.length} onClick={exportFile}>
                <Icon name="download" size={16} /> {t('Export JSON')}
              </button>
              <button className="button secondary" disabled={!definition.steps.length} onClick={save}>
                {t('Save workflow locally')}
              </button>
            </div>
          </fieldset>
        </section>
        <section className="panel workflow-presets" ref={library} tabIndex={-1}>
          <h2>{t('Presets')}</h2>
          <div className="workflow-preset-list">
            {workflowPresets.map((preset, index) => {
              const details = presetDetails[index]
              const example = 'example' in details ? details.example : undefined
              return (
                <article key={preset.name} className="workflow-preset">
                  <h3>
                    <button
                      className="quiet-button workflow-preset-name"
                      disabled={busy}
                      onClick={() => {
                        choosePreset(preset)
                        actionPanel.current?.focus()
                      }}
                    >
                      {t(preset.name)}
                    </button>
                  </h3>
                  <dl>
                    <div>
                      <dt>{t('Input')}</dt>
                      <dd>{t(details.input)}</dd>
                    </div>
                    <div>
                      <dt>{t('Output')}</dt>
                      <dd>{t(details.output)}</dd>
                    </div>
                  </dl>
                  <ol>
                    {preset.steps.map((step) => (
                      <li key={step.tool}>
                        <ToolIcon id={step.tool} size={20} />
                        {name(toolsById.get(step.tool)!)}
                      </li>
                    ))}
                  </ol>
                  {example && (
                    <button
                      aria-label={t('Use sample inputs for {preset}', { preset: t(preset.name) })}
                      className="button secondary"
                      disabled={busy}
                      onClick={() => void useSample(preset, example)}
                    >
                      {t('Use sample inputs')}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
          {saved.length > 0 && (
            <>
              <h2>{t('Saved workflows')}</h2>
              <ul className="file-list">
                {saved.map((item) => (
                  <li key={item.name}>
                    <button
                      className="icon-button"
                      disabled={busy}
                      aria-label={t('workflow.copy') + ' ' + item.name}
                      onClick={() => {
                        choose({ ...item, name: t('workflow.copyName', { name: item.name }) })
                        editor.current?.focus()
                      }}
                    >
                      <Icon name="copy" size={17} />
                    </button>
                    <button
                      className="quiet-button"
                      onClick={() => {
                        choose(item)
                        actionPanel.current?.focus()
                      }}
                      disabled={busy}
                    >
                      {item.name}
                    </button>
                    <button
                      className="icon-button"
                      aria-label={t('Delete workflow {name}', { name: item.name })}
                      disabled={busy}
                      onClick={() =>
                        confirm({
                          title: t('Delete workflow {name}', { name: item.name }),
                          detail: t(
                            'Only this saved definition will be deleted. The open draft and your files will stay.',
                          ),
                          focusAfterConfirm: library,
                          action: () => remove(item.name),
                        })
                      }
                    >
                      <Icon name="trash" size={17} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
      {dialog === 'pick' && first && (
        <PickWorkspaceFiles
          tool={first}
          limit={Number.MAX_SAFE_INTEGER}
          use={(selected) => {
            setFiles(selected)
            setResult(undefined)
          }}
          close={() => setDialog(null)}
        />
      )}
      {dialog === 'send' && result?.kind === 'files' && (
        <SendFiles files={result.files} close={() => setDialog(null)} />
      )}
    </>
  )
}
