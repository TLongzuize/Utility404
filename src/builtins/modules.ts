import type { Processor } from '../engine/types'
import { checkMemory } from '../engine/memory'
const handlers = import.meta.glob<{ process: Processor }>('./*/processor.ts')
export const process: Processor = async (id, job, report, signal) => {
  const load = handlers['./' + id + '/processor.ts']
  if (!load) throw Error('Unknown built-in tool.')
  checkMemory((job.options.text?.length ?? 0) * 16 + job.files.reduce((n, f) => Math.max(n, f.size * 4), 0))
  return (await load()).process(id, job, report, signal)
}
