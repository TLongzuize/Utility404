import type { UserMessage } from './messages'

export type Category =
  'pdf' | 'image' | 'audio' | 'video' | 'files' | 'developer' | 'text' | 'security' | 'design' | 'calculators'
export type Pack = 'foundation' | 'image' | 'pdf' | 'audio' | 'video' | 'files' | 'extras' | 'modules'

export type Field = {
  id: string
  label: string
  type: 'textarea' | 'text' | 'number' | 'select' | 'password' | 'checkbox'
  initial?: string
  hiddenWhen?: { field: string; value: string }
  placeholder?: string
  options?: readonly (string | readonly [value: string, label: string])[]
  min?: number
  max?: number
  step?: string
  help?: string
}

export type Tool = {
  id: string
  name: string
  description: string
  category: Category
  icon: string
  keywords: readonly string[]
  inputFormats: readonly string[]
  outputFormats: readonly string[]
  engine: Pack
  browser: string
  offline: 'after-load'
  accessibility: string
  validation: string
  limitations: string
  notice?: string
  version: string
  status: 'stable' | 'experimental'
  fields: readonly Field[]
  files?: { accept?: string; min: number; max?: number; batch?: boolean; empty?: boolean }
  workflowFiles?: 'one' | 'per-input' | 'per-page' | 'variable'
  sample?: Readonly<Record<string, string>>
  outputExtension?: string
  sensitive?: boolean
}

export type Options = Record<string, string>
export type AudioSamples = { sampleRate: number; tracks: Float32Array<ArrayBuffer>[] }
export type Job = { options: Options; files: File[]; audio?: (AudioSamples | null)[]; reviewBatch?: boolean }
export type JsonNode = { value: string } | { type: 'array' | 'object'; children: [string, JsonNode][] }
export type ResultItem = { input: number; output: number } | { input: number; error: UserMessage }
export type JobResult = {
  warning?: UserMessage
  text?: string
  files?: File[]
  items?: ResultItem[]
  facts?: [string, string][]
  tree?: JsonNode
  markdown?: string
  colors?: string[]
  extension?: string
}
export type Report = (completed: number, total: number) => void
export type Processor = (
  id: string,
  job: Job,
  report: Report,
  signal?: AbortSignal,
) => Promise<JobResult> | JobResult

export type WorkerRequest = { id: string; pack: Pack; job: Job }
export type WorkerResponse =
  | { kind: 'result'; result: JobResult }
  | { kind: 'progress'; completed: number; total: number }
  | { kind: 'error'; detail: UserMessage }
