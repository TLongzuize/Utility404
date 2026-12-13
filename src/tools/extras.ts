import type { Processor } from '../engine/types'
import { extraEngine } from './extra-engine'

export const process: Processor = async (id, job, report, signal) => {
  const engine = extraEngine(id)
  const module =
    engine === 'text-extras'
      ? await import('./text-extras')
      : engine === 'design'
        ? await import('./design')
        : engine === 'calculators'
          ? await import('./calculators')
          : await import('./developer')
  return module.process(id, job, report, signal)
}
