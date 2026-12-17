import { mean } from '../../engine/mean'
import type { Processor } from '../../engine/types'
export const process: Processor = (_, { options }) => {
  const raw = options.text.trim().split(/\s*,\s*|\s+/)
  if (raw.some((s) => !/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(s)))
    throw Error('Enter a list of numbers.')
  const values = raw
    .map((token) => {
      const value = Number(token)
      if (value === 0 && /[1-9]/.test(token.split(/e/i, 1)[0]))
        throw Error('Values exceed the supported numeric range.')
      if (
        !Number.isSafeInteger(value) &&
        /^[-+]?\d+$/.test(token) &&
        (!Number.isFinite(value) || BigInt(token) !== BigInt(value))
      )
        throw Error('Values exceed the supported numeric range.')
      return value
    })
    .sort((a, b) => a - b)
  if (!values.every(Number.isFinite)) throw Error('Values exceed the supported numeric range.')
  const n = values.length
  const center = mean(values)
  // Scale by the largest distance first. A finite deviation can still
  // overflow or vanish if its square is taken in the original units.
  const scale = Math.max(center - values[0], values[n - 1] - center)
  const squares = scale ? values.reduce((sum, x) => sum + ((x - center) / scale) ** 2, 0) : 0
  const populationDeviation = scale * Math.sqrt(squares / n)
  if (scale && !populationDeviation) throw Error('Values exceed the supported numeric range.')
  const low = values[Math.floor((n - 1) / 2)],
    high = values[Math.floor(n / 2)]
  const summary = {
    count: n,
    min: values[0],
    max: values[n - 1],
    range: values[n - 1] - values[0],
    mean: center,
    median: mean([low, high]),
    populationDeviation,
  }
  if (!Object.values(summary).every(Number.isFinite))
    throw Error('Values exceed the supported numeric range.')
  return { text: JSON.stringify(summary, null, 2) }
}
