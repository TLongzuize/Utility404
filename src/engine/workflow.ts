import { modules } from '../builtins'
import { toolsById } from '../tools/registry'
import { runTool } from './runner'
import { messageDetail, renderMessage, userError, UserError, type UserMessage } from './messages'
import type { Field, Options } from './types'
import { initialOptions, number, validateJob } from './validation'
import { supportsFile } from './workspace'
import { selectedPageCount } from './pdf-pages'

export type Step = { tool: string; options: Options }
export type Workflow = { type: 'utility404-workflow'; version: 1; name: string; steps: Step[] }
export type WorkflowInput = { kind: 'files'; files: File[] } | { kind: 'text'; text: string }
export type WorkflowOutput = WorkflowInput & { warning?: UserMessage }
export type WorkflowProgress = { step: number; total: number; units?: [number, number] }

const readers = new Set(modules.filter((m) => m.workflow === 'file-text').map((m) => m.id))
const supported = [
  ...readers,
  'image-convert',
  'image-compress',
  'image-resize',
  'image-crop',
  'image-strip',
  'image-rotate',
  'image-filter',
  'image-watermark',
  'image-to-pdf',
  'merge-pdf',
  'split-pdf',
  'extract-pdf-pages',
  'remove-pdf-pages',
  'reorder-pdf-pages',
  'rotate-pdf',
  'pdf-to-image',
  'pdf-page-numbers',
  'pdf-watermark',
  'audio-convert',
  'audio-cut',
  'audio-merge',
  'audio-compress',
  'audio-normalize',
  'audio-volume',
  'audio-fade',
  'audio-channels',
  'file-rename',
  'zip-create',
  'zip-extract',
  'json-formatter',
  'json-minifier',
  'json-to-csv',
  'csv-to-json',
  'case-converter',
  'text-cleaner',
  'sort-lines',
  'line-dedupe',
  ...modules.filter((m) => m.workflow === 'text').map((m) => m.id),
]
// Workflow JSON v1 stores IDs only. Never silently substitute a new incompatible major.
export const workflowTools = supported.map((id) => {
  const value = toolsById.get(id)
  if (!value || !value.version.startsWith('1.'))
    throw Error('Workflow v1 requires a compatible adapter for ' + id)
  return value
})

export const workflow = (name = 'Untitled workflow', steps: Step[] = []): Workflow => ({
  type: 'utility404-workflow',
  version: 1,
  name,
  steps,
})
const step = (tool: string, options: Options = {}): Step => ({ tool, options })
export const workflowPresets = [
  workflow('Compress and anonymize images', [
    step('image-strip'),
    step('image-compress', { format: 'jpeg', quality: '78' }),
  ]),
  workflow('Resize images and make a PDF', [
    step('image-resize', { width: '1400', height: '1400' }),
    step('image-to-pdf'),
  ]),
  workflow('Extract PDF pages and export PNGs', [step('split-pdf'), step('pdf-to-image')]),
  workflow('Convert audio and normalize peaks', [step('audio-convert'), step('audio-normalize')]),
  workflow('Rename files and create a ZIP', [step('file-rename'), step('zip-create')]),
  workflow('Format JSON and export CSV', [step('json-formatter'), step('json-to-csv')]),
  workflow('Read scans and count words', [step('image-ocr'), step('word-frequency')]),
]

function record(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype
}

function keys(input: Record<string, unknown>, allow: readonly string[]) {
  if (Object.keys(input).some((key) => !allow.includes(key)))
    throw new Error('The workflow contains an unsupported property.')
}

export function configFields(toolId: string) {
  const tool = toolsById.get(toolId)
  return (
    tool?.fields.filter(
      (field) => field.id !== 'text' && field.type !== 'password' && field.type !== 'textarea',
    ) ?? []
  )
}

function validateOption(field: Field, value: string) {
  if (field.type === 'number')
    number(
      value,
      field.label,
      field.min ?? -Number.MAX_VALUE,
      field.max ?? Number.MAX_VALUE,
      field.step !== 'any',
    )
  if (
    field.type === 'select' &&
    !field.options?.some((choice) => (typeof choice === 'string' ? choice : choice[0]) === value)
  ) {
    throw userError('Choose a supported value for {field}.', { field: { key: field.label } })
  }
  if (field.type === 'checkbox' && value !== '' && value !== 'true' && value !== 'false')
    throw userError('Choose a boolean value for {field}.', { field: { key: field.label } })
}

// Drop only invalid draft values when their controls disappear. Keep the
// import validator strict and retain valid settings for switching back.
export function editStepOption(step: Step, id: string, value: string): Step {
  const options = { ...step.options, [id]: value }
  for (const field of configFields(step.tool)) {
    if (field.hiddenWhen?.field !== id || field.hiddenWhen.value !== value || !(field.id in options)) continue
    try {
      validateOption(field, options[field.id])
    } catch (error) {
      if (!(error instanceof UserError)) throw error
      delete options[field.id]
    }
  }
  return { ...step, options }
}

export function parseWorkflow(input: unknown): Workflow {
  if (!record(input)) throw new Error('Choose a Workflow JSON object.')
  keys(input, ['type', 'version', 'name', 'steps'])
  if (
    input.type !== 'utility404-workflow' ||
    input.version !== 1 ||
    typeof input.name !== 'string' ||
    !input.name.trim() ||
    !Array.isArray(input.steps)
  ) {
    throw new Error('Choose a named Utility404 workflow in format version 1.')
  }
  const steps: Step[] = input.steps.map((entry: unknown, index) => {
    if (!record(entry)) throw userError('Step {index} must be a step object.', { index: index + 1 })
    keys(entry, ['tool', 'options'])
    if (typeof entry.tool !== 'string' || !supported.includes(entry.tool) || !toolsById.has(entry.tool))
      throw userError('Step {index} uses an unsupported tool.', { index: index + 1 })
    if (!record(entry.options)) throw userError('Step {index} has invalid options.', { index: index + 1 })
    const fields = configFields(entry.tool)
    keys(
      entry.options,
      fields.map((field) => field.id),
    )
    const options = Object.entries(entry.options).map(([key, value]) => {
      if (typeof value !== 'string')
        throw userError('Step {index} option values must be strings.', { index: index + 1 })
      validateOption(
        fields.find((field) => field.id === key)!,
        value,
      )
      return [key, value]
    })
    return step(entry.tool, Object.fromEntries(options))
  })
  return workflow(input.name.trim(), steps)
}

function formats(values: readonly string[]) {
  return values.map((value) => {
    const format = value.toLowerCase()
    if (format.includes('wav')) return 'wav'
    if (format.includes('browser-decodable')) return 'audio'
    return format
  })
}

type Count = { min: number; max: number }
export type WorkflowIssue =
  | { kind: 'empty'; index: -1 }
  | { kind: 'format'; index: number; tool: string; previous: string }
  | { kind: 'few' | 'many'; index: number; tool: string; required: number; possible: number }

function fileCountIssue(
  tool: NonNullable<ReturnType<typeof toolsById.get>>,
  count: Count,
  index: number,
): WorkflowIssue | undefined {
  if (!tool.files) return
  if (count.max < tool.files.min)
    return { kind: 'few', index, tool: tool.id, required: tool.files.min, possible: count.max }
  // The workflow runs single-file tools once per file.
  if (tool.files.max && tool.files.max > 1 && count.min > tool.files.max) {
    return { kind: 'many', index, tool: tool.id, required: tool.files.max, possible: count.min }
  }
}

export function inspectWorkflow(work: Workflow, fileCount?: number): WorkflowIssue | undefined {
  if (!work.steps.length) return { kind: 'empty', index: -1 }
  let count: Count = fileCount === undefined ? { min: 1, max: Infinity } : { min: fileCount, max: fileCount }
  let output: string[] = []
  let lastFiles: boolean | undefined
  for (const [index, entry] of work.steps.entries()) {
    const tool = toolsById.get(entry.tool)!
    const files = !!tool.files
    const accepts = formats(tool.inputFormats)
    if (
      lastFiles !== undefined &&
      (lastFiles !== files ||
        (!accepts.includes(files ? 'any file' : 'text') &&
          !output.includes(files ? 'file' : 'text') &&
          output.some((value) => !accepts.includes(value))))
    ) {
      return { kind: 'format', index, tool: tool.id, previous: work.steps[index - 1].tool }
    }
    if (files) {
      const mismatch = fileCountIssue(tool, count, index)
      if (mismatch) return mismatch
      count = { min: Math.max(count.min, tool.files!.min), max: count.max }
      const calls = tool.files!.max === 1 ? count : { min: 1, max: 1 }
      switch (tool.workflowFiles) {
        case 'one':
          count = calls
          break
        case 'per-input':
          break
        case 'per-page': {
          let pages: number | undefined
          try {
            pages = selectedPageCount(entry.options.pages ?? '')
          } catch {
            /* The processor will validate the selection. */
          }
          count =
            pages === undefined
              ? { min: calls.min, max: Infinity }
              : { min: calls.min * pages, max: calls.max * pages }
          break
        }
        default:
          count = { min: calls.min, max: Infinity }
      }
    }
    const configured = entry.options.format ?? initialOptions(tool.fields).format
    const provided = formats(tool.outputFormats)
    if (configured && provided.includes(configured)) output = [configured]
    else if (entry.tool !== 'file-rename' || !output.length) output = provided
    lastFiles = files && !readers.has(tool.id)
  }
}

export function workflowIssueMessage(issue: WorkflowIssue): UserMessage {
  if (issue.kind === 'empty') return { key: 'Add at least one step to run this workflow.' }
  const step = { index: issue.index + 1, tool: { key: toolsById.get(issue.tool)!.name } }
  if (issue.kind === 'format')
    return {
      key: 'Step {index} ({tool}) cannot accept the output of {previous}.',
      values: { ...step, previous: { key: toolsById.get(issue.previous)!.name } },
    }
  if (issue.kind === 'many')
    return {
      key: 'Step {index} ({tool}) accepts up to {required} files. Reduce the number of files it receives.',
      values: { ...step, required: issue.required },
    }
  const key =
    issue.index === 0
      ? 'Step {index} ({tool}) needs at least {required} files and can receive only {possible}. Select more input files.'
      : 'Step {index} ({tool}) needs at least {required} files and can receive only {possible}. Change the preceding step to produce more files, or remove this step.'
  return { key, values: { ...step, required: issue.required, possible: issue.possible } }
}

export function describeWorkflowIssue(issue: WorkflowIssue) {
  return renderMessage(workflowIssueMessage(issue))
}

export function inspect(work: Workflow) {
  const issue = inspectWorkflow(work)
  return issue ? describeWorkflowIssue(issue) : ''
}

export async function executeWorkflow(
  work: Workflow,
  input: WorkflowInput,
  signal: AbortSignal,
  report: (value: WorkflowProgress) => void = () => {},
  execute = runTool,
): Promise<WorkflowOutput> {
  const validated = parseWorkflow(work)
  const incompatible = inspectWorkflow(validated, input.kind === 'files' ? input.files.length : undefined)
  if (incompatible) throw new UserError(workflowIssueMessage(incompatible))
  let current = input
  let warning: UserMessage | undefined
  for (const [index, entry] of validated.steps.entries()) {
    signal.throwIfAborted()
    const tool = toolsById.get(entry.tool)!
    const options = { ...initialOptions(tool.fields), ...entry.options }
    const progress = (units?: [number, number]) =>
      report({ step: index + 1, total: validated.steps.length, units })
    if (current.kind === 'files' && tool.files) {
      const count = current.files.length
      const issue = fileCountIssue(tool, { min: count, max: count }, index)
      if (issue) throw new UserError(workflowIssueMessage(issue))
    }
    progress()
    try {
      if (current.kind === 'text' && !tool.files) {
        const result = await execute(
          tool,
          { files: [], options: { ...options, text: current.text } },
          signal,
          (done, total) => progress([done, total]),
        )
        if (typeof result.text !== 'string') throw new Error('The tool returned no text.')
        warning ??= result.warning
        current = { kind: 'text', text: result.text }
      } else if (current.kind === 'files' && tool.files) {
        if (!current.files.length) throw new Error('Choose at least one input file.')
        if (!current.files.every((file) => supportsFile(tool, file)))
          throw new Error('This step does not support one or more input file types.')
        const batches = tool.files.max === 1 ? current.files.map((file) => [file]) : [current.files]
        const output: File[] = []
        const texts: string[] = []
        for (const [batchIndex, files] of batches.entries()) {
          signal.throwIfAborted()
          const job = { files, options }
          validateJob(tool, job)
          const result = await execute(tool, job, signal, (done, total) => {
            if (batches.length === 1) progress([done, total])
          })
          warning ??= result.warning
          if (readers.has(tool.id)) {
            if (typeof result.text !== 'string') throw Error('The tool returned no text.')
            texts.push(result.text)
          } else {
            if (!result.files?.length) throw new Error('The tool returned no files.')
            for (const file of result.files) output.push(file)
          }
          if (batches.length > 1) progress([batchIndex + 1, batches.length])
        }
        current = readers.has(tool.id)
          ? { kind: 'text', text: texts.join('\n\n\f\n\n') }
          : { kind: 'files', files: output }
      } else throw new Error('Provide the expected input type.')
    } catch (error) {
      signal.throwIfAborted()
      throw userError('Step {index} ({tool}): {reason}', {
        index: index + 1,
        tool: { key: tool.name },
        reason: messageDetail(error),
      })
    }
  }
  signal.throwIfAborted()
  return warning ? { ...current, warning } : current
}
