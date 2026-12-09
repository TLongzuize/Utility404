import type { Processor } from '../engine/types'

const text = new Set(['text-reverse', 'text-normalize', 'lorem-ipsum', 'text-hex', 'text-hash', 'random-bytes'])
const designs = new Set(['qr-generator', 'qr-reader', 'color-converter', 'color-palette', 'css-gradient', 'css-shadow', 'contrast-checker', 'url-parser', 'query-editor'])
const calculations = new Set(['aspect-ratio', 'scientific', 'percentage', 'unit-converter', 'data-storage', 'temperature', 'time-zone', 'date-difference', 'age-calculator', 'ratio-calculator', 'average'])

export const process: Processor = async (id, job, report, signal) => {
  const module = text.has(id) ? await import('./text-extras') : designs.has(id) ? await import('./design') :
    calculations.has(id) ? await import('./calculators') : await import('./developer')
  return module.process(id, job, report, signal)
}
