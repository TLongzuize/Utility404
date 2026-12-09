import type { Field, Job, Tool } from './types'

export function number(value: string | undefined, label: string, min: number, max: number, integer = true) {
  const parsed = Number(value)
  if (!value?.trim() || !Number.isFinite(parsed) || parsed < min || parsed > max || (integer && !Number.isInteger(parsed))) {
    throw new Error(`Enter ${label} between ${min} and ${max}${integer ? ' as a whole number' : ''}.`)
  }
  return parsed
}

export function initialOptions(fields: readonly Field[]) {
  return Object.fromEntries(fields.map(field => [field.id, field.initial ?? '']))
}

export function safeName(name: string) {
  // eslint-disable-next-line no-control-regex -- remove control characters from download names.
  const cleaned = name.trim().replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '_').replace(/^\.+|[. ]+$/g, '').trim()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(cleaned)) return '_' + cleaned
  return cleaned || 'output'
}

export function stem(name: string) {
  return name.replace(/\.[^.]+$/, '') || 'output'
}

export function validateJob(tool: Tool, job: Job) {
  if (!tool.files) return
  if (job.files.length < tool.files.min) throw new Error(`Choose at least ${tool.files.min} file${tool.files.min === 1 ? '' : 's'}.`)
  if (tool.files.max !== undefined && job.files.length > tool.files.max) throw new Error(`Choose up to ${tool.files.max} files for this operation.`)
  if (!tool.files.empty && job.files.some(file => file.size === 0)) throw new Error('Remove empty files and try again.')
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Processing failed. Check your input and available device memory.'
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KiB', 'MiB', 'GiB', 'TiB']
  const power = Math.min(units.length, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** power).toLocaleString(undefined, { maximumFractionDigits: 1 })} ${units[power - 1]}`
}
