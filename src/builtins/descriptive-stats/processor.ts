import type { Processor } from '../../engine/types'
export const process: Processor = (_, { options }) => {
  const raw = options.text.trim().split(/\s*,\s*|\s+/)
  if (raw.some((s) => !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s)))
    throw Error('Enter a list of numbers.')
  const values = raw.map(Number).sort((a, b) => a - b)
  let n = 0,
    mean = 0,
    m2 = 0
  for (const x of values) {
    const delta = x - mean
    mean += delta / ++n
    m2 += delta * (x - mean)
  }
  const low = values[Math.floor((n - 1) / 2)],
    high = values[Math.floor(n / 2)]
  const summary = {
    count: n,
    min: values[0],
    max: values[n - 1],
    range: values[n - 1] - values[0],
    mean,
    median: low + (high - low) / 2,
    populationDeviation: Math.sqrt(m2 / n),
  }
  if (!Object.values(summary).every(Number.isFinite))
    throw Error('Values exceed the supported numeric range.')
  return { text: JSON.stringify(summary, null, 2) }
}
