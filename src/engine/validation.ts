import type { Field, Job, Tool } from './types'
import { messageDetail, renderMessage, userError } from './messages'

export function number(value: string | undefined, label: string, min: number, max: number, integer = true) {
  const parsed = Number(value)
  if (
    !value?.trim() ||
    !Number.isFinite(parsed) ||
    parsed < min ||
    parsed > max ||
    (integer && !Number.isInteger(parsed))
  ) {
    throw userError(
      integer
        ? 'Enter {label} between {min} and {max} as a whole number.'
        : 'Enter {label} between {min} and {max}.',
      {
        label: { key: label },
        min: String(min),
        max: String(max),
      },
    )
  }
  return parsed
}

export function initialOptions(fields: readonly Field[]) {
  return Object.fromEntries(fields.map((field) => [field.id, field.initial ?? '']))
}

export function safeName(name: string) {
  const cleaned = name
    .trim()
    // eslint-disable-next-line no-control-regex -- remove control characters from download names.
    .replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '_')
    .replace(/^\.+|[. ]+$/g, '')
    .trim()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(cleaned)) return '_' + cleaned
  return cleaned || 'output'
}

export function stem(name: string) {
  return name.replace(/\.[^.]+$/, '') || 'output'
}

export function validateJob(tool: Tool, job: Job) {
  if (!tool.files) return
  if (job.files.length < tool.files.min)
    throw userError(tool.files.min === 1 ? 'Choose at least 1 file.' : 'Choose at least {count} files.', {
      count: tool.files.min,
    })
  if (tool.files.max !== undefined && job.files.length > tool.files.max)
    throw userError('Choose up to {count} files for this operation.', { count: tool.files.max })
  const reviewsImages = job.reviewBatch && tool.engine === 'image' && tool.workflowFiles === 'per-input'
  if (!reviewsImages && !tool.files.empty && job.files.some((file) => file.size === 0))
    throw new Error('Remove empty files and try again.')
}

export function message(error: unknown) {
  return renderMessage(messageDetail(error))
}

export function fileSize(bytes: number, locale?: string) {
  if (bytes < 1024) return `${bytes.toLocaleString(locale)} B`
  const units = ['KiB', 'MiB', 'GiB', 'TiB']
  const power = Math.min(units.length, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${(bytes / 1024 ** power).toLocaleString(locale, { maximumFractionDigits: 1 })} ${units[power - 1]}`
}
