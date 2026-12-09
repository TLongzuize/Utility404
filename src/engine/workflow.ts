import { toolsById } from '../tools/registry'
import { runTool } from './runner'
import type { Field, Options } from './types'
import { initialOptions, number, validateJob } from './validation'
import { supportsFile } from './workspace'

export type Step = { tool: string; options: Options }
export type Workflow = { type: 'utility404-workflow'; version: 1; name: string; steps: Step[] }
export type WorkflowInput = { kind: 'files'; files: File[] } | { kind: 'text'; text: string }
type Progress = { step: number; total: number; units?: [number, number] }

const supported = [
  'image-convert', 'image-compress', 'image-resize', 'image-crop', 'image-strip', 'image-rotate', 'image-filter', 'image-watermark',
  'image-to-pdf', 'merge-pdf', 'split-pdf', 'extract-pdf-pages', 'remove-pdf-pages', 'reorder-pdf-pages', 'rotate-pdf', 'pdf-to-image',
  'pdf-page-numbers', 'pdf-watermark', 'audio-convert', 'audio-cut', 'audio-merge', 'audio-compress', 'audio-normalize', 'audio-volume',
  'audio-fade', 'audio-channels', 'file-rename', 'zip-create', 'zip-extract',
  'json-formatter', 'json-minifier', 'json-to-csv', 'csv-to-json', 'case-converter', 'text-cleaner', 'sort-lines', 'line-dedupe',
]
export const workflowTools = supported.flatMap(id => toolsById.get(id) ?? [])

export const workflow = (name = 'Untitled workflow', steps: Step[] = []): Workflow => ({ type: 'utility404-workflow', version: 1, name, steps })
const step = (tool: string, options: Options = {}): Step => ({ tool, options })
export const workflowPresets = [
  workflow('Compress and anonymize images', [step('image-strip'), step('image-compress', { format: 'jpeg', quality: '78' })]),
  workflow('Resize images and make a PDF', [step('image-resize', { width: '1400', height: '1400' }), step('image-to-pdf')]),
  workflow('Extract PDF pages and export PNGs', [step('split-pdf'), step('pdf-to-image')]),
  workflow('Convert audio and normalize peaks', [step('audio-convert'), step('audio-normalize')]),
  workflow('Rename files and create a ZIP', [step('file-rename'), step('zip-create')]),
  workflow('Format JSON and export CSV', [step('json-formatter'), step('json-to-csv')]),
]

function record(input: unknown): input is Record<string, unknown> {
  return !!input && typeof input === 'object' && Object.getPrototypeOf(input) === Object.prototype
}

function keys(input: Record<string, unknown>, allow: readonly string[]) {
  if (Object.keys(input).some(key => !allow.includes(key))) throw new Error('The workflow contains an unsupported property.')
}

export function configFields(toolId: string) {
  const tool = toolsById.get(toolId)
  return tool?.fields.filter(field => field.id !== 'text' && field.type !== 'password' && field.type !== 'textarea') ?? []
}

function validateOption(field: Field, value: string) {
  if (field.type === 'number') number(value, field.label, field.min ?? -Number.MAX_VALUE, field.max ?? Number.MAX_VALUE, field.step !== 'any')
  if (field.type === 'select' && !field.options?.some(choice => (typeof choice === 'string' ? choice : choice[0]) === value)) {
    throw new Error(`Choose a supported value for ${field.label}.`)
  }
  if (field.type === 'checkbox' && value !== '' && value !== 'true' && value !== 'false') throw new Error(`Choose a boolean value for ${field.label}.`)
}

export function parseWorkflow(input: unknown): Workflow {
  if (!record(input)) throw new Error('Choose a Workflow JSON object.')
  keys(input, ['type', 'version', 'name', 'steps'])
  if (input.type !== 'utility404-workflow' || input.version !== 1 || typeof input.name !== 'string' || !input.name.trim() || !Array.isArray(input.steps)) {
    throw new Error('Choose a named Utility404 workflow in format version 1.')
  }
  const steps: Step[] = input.steps.map((entry: unknown, index) => {
    if (!record(entry)) throw new Error(`Step ${index + 1} must be a step object.`)
    keys(entry, ['tool', 'options'])
    if (typeof entry.tool !== 'string' || !supported.includes(entry.tool) || !toolsById.has(entry.tool)) throw new Error(`Step ${index + 1} uses an unsupported tool.`)
    if (!record(entry.options)) throw new Error(`Step ${index + 1} has invalid options.`)
    const fields = configFields(entry.tool)
    keys(entry.options, fields.map(field => field.id))
    const options = Object.entries(entry.options).map(([key, value]) => {
      if (typeof value !== 'string') throw new Error(`Step ${index + 1} option values must be strings.`)
      validateOption(fields.find(field => field.id === key)!, value)
      return [key, value]
    })
    return step(entry.tool, Object.fromEntries(options))
  })
  return workflow(input.name.trim(), steps)
}

function formats(values: readonly string[]) {
  return values.map(value => {
    const format = value.toLowerCase()
    if (format.includes('wav')) return 'wav'
    if (format.includes('browser-decodable')) return 'audio'
    return format
  })
}

export function inspect(work: Workflow) {
  if (!work.steps.length) return 'Add at least one step to run this workflow.'
  let output: string[] = []
  let lastFiles: boolean | undefined
  for (const [index, entry] of work.steps.entries()) {
    const tool = toolsById.get(entry.tool)!
    const files = !!tool.files
    const accepts = formats(tool.inputFormats)
    if (lastFiles !== undefined && (lastFiles !== files || (!accepts.includes(files ? 'any file' : 'text') &&
      !output.includes(files ? 'file' : 'text') && output.some(value => !accepts.includes(value))))) {
      const previous = toolsById.get(work.steps[index - 1].tool)!.name
      return `Step ${index + 1} (${tool.name}) cannot accept the output of ${previous}.`
    }
    const configured = entry.options.format ?? initialOptions(tool.fields).format
    const provided = formats(tool.outputFormats)
    if (configured && provided.includes(configured)) output = [configured]
    else if (entry.tool !== 'file-rename' || !output.length) output = provided
    lastFiles = files
  }
  return ''
}

export async function executeWorkflow(work: Workflow, input: WorkflowInput, signal: AbortSignal, report: (value: Progress) => void = () => {}, execute = runTool) {
  const validated = parseWorkflow(work)
  const incompatible = inspect(validated)
  if (incompatible) throw new Error(incompatible)
  let current = input
  for (const [index, entry] of validated.steps.entries()) {
    signal.throwIfAborted()
    const tool = toolsById.get(entry.tool)!
    const options = { ...initialOptions(tool.fields), ...entry.options }
    const progress = (units?: [number, number]) => report({ step: index + 1, total: validated.steps.length, units })
    progress()
    try {
      if (current.kind === 'text' && !tool.files) {
        const result = await execute(tool, { files: [], options: { ...options, text: current.text } }, signal, (done, total) => progress([done, total]))
        if (typeof result.text !== 'string') throw new Error('The tool returned no text.')
        current = { kind: 'text', text: result.text }
      } else if (current.kind === 'files' && tool.files) {
        if (!current.files.length) throw new Error('Choose at least one input file.')
        if (!current.files.every(file => supportsFile(tool, file))) throw new Error('This step does not support one or more input file types.')
        const batches = tool.files.max === 1 ? current.files.map(file => [file]) : [current.files]
        const output: File[] = []
        for (const [batchIndex, files] of batches.entries()) {
          signal.throwIfAborted()
          const job = { files, options }
          validateJob(tool, job)
          const result = await execute(tool, job, signal, (done, total) => { if (batches.length === 1) progress([done, total]) })
          if (!result.files?.length) throw new Error('The tool returned no files.')
          for (const file of result.files) output.push(file)
          if (batches.length > 1) progress([batchIndex + 1, batches.length])
        }
        current = { kind: 'files', files: output }
      } else throw new Error('Provide the expected input type.')
    } catch (error) {
      signal.throwIfAborted()
      throw new Error(`Step ${index + 1} (${tool.name}): ${error instanceof Error ? error.message : 'Processing failed.'}`, { cause: error })
    }
  }
  signal.throwIfAborted()
  return current
}
