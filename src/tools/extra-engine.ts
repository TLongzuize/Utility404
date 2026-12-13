const text = new Set([
  'text-reverse',
  'text-normalize',
  'lorem-ipsum',
  'text-hex',
  'text-hash',
  'random-bytes',
])
const designs = new Set([
  'qr-generator',
  'qr-reader',
  'color-converter',
  'color-palette',
  'css-gradient',
  'css-shadow',
  'contrast-checker',
  'url-parser',
  'query-editor',
])
const calculations = new Set([
  'aspect-ratio',
  'scientific',
  'percentage',
  'unit-converter',
  'data-storage',
  'temperature',
  'time-zone',
  'date-difference',
  'age-calculator',
  'ratio-calculator',
  'average',
])

// Keep preparation and the worker's dynamic import on the same engine.
export function extraEngine(id: string) {
  if (text.has(id)) return 'text-extras'
  if (designs.has(id)) return 'design'
  if (calculations.has(id)) return 'calculators'
  return 'developer'
}
