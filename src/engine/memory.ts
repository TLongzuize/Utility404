import { UserError, type UserMessage } from './messages'
import type { Job, Tool } from './types'

const MiB = 1024 ** 2
export function memoryBudget(deviceGiB = (globalThis.navigator as (Navigator & { deviceMemory?: number }) | undefined)?.deviceMemory) {
  return deviceGiB && Number.isFinite(deviceGiB) && deviceGiB > 0 ? Math.min(1024, deviceGiB * 128) * MiB : 256 * MiB
}

export function memoryIssue(bytes: number, budget = memoryBudget()): UserMessage | undefined {
  if (bytes <= budget) return
  return {
    key: 'Estimated memory exceeds the {limit} MiB working budget. Try smaller files, fewer files per batch, or a lower output resolution.',
    values: { limit: budget / MiB },
  }
}

export class MemoryLimitError extends UserError {}

export function checkMemory(bytes: number) {
  const issue = memoryIssue(bytes)
  if (issue) throw new MemoryLimitError(issue)
}

export function estimateJobMemory(tool: Pick<Tool, 'id' | 'engine'>, { files, options }: Job) {
  const total = files.reduce((sum, file) => sum + file.size, 0)
  const largest = files.reduce((max, file) => Math.max(max, file.size), 0)
  switch (tool.id) {
    case 'file-base64':
    case 'image-base64': return largest * 5
    case 'base64-file':
    case 'base64-image': return (options.text?.length ?? 0) * 4
    case 'file-checksum':
    case 'file-integrity':
    case 'file-duplicates': return largest * 2
    case 'file-decrypt':
    case 'file-encrypt': return total + largest * 3
    case 'package-outputs':
    case 'zip-create': return total + files.length * 256
    case 'zip-extract': return largest
  }
  if (tool.engine === 'pdf') return total * 10
  if (tool.engine === 'audio') return total * 4
  if (tool.engine === 'image') return total + largest * 2
  return 0
}
