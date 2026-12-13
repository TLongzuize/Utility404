import { isoDate } from './foundation'
import type { JobResult, Options, Processor } from '../engine/types'
import { number } from '../engine/validation'

const day = 86_400_000
const parse = (input: string | undefined, label: string, min = -Number.MAX_VALUE) =>
  number(input, label, min, Number.MAX_VALUE, false)
const units: Readonly<Record<string, [string, number]>> = {
  mm: ['length', 0.001],
  cm: ['length', 0.01],
  m: ['length', 1],
  km: ['length', 1000],
  in: ['length', 0.0254],
  ft: ['length', 0.3048],
  mi: ['length', 1609.344],
  g: ['mass', 0.001],
  kg: ['mass', 1],
  oz: ['mass', 0.028349523125],
  lb: ['mass', 0.45359237],
  s: ['time', 1],
  min: ['time', 60],
  h: ['time', 3600],
  day: ['time', 86400],
}
const storage: Readonly<Record<string, number>> = {
  bit: 0.125,
  B: 1,
  KB: 1e3,
  MB: 1e6,
  GB: 1e9,
  TB: 1e12,
  KiB: 2 ** 10,
  MiB: 2 ** 20,
  GiB: 2 ** 30,
  TiB: 2 ** 40,
}

function value(result: number) {
  if (!Number.isFinite(result))
    throw new Error('The result is outside the finite number range. Check your inputs.')
  return String(Number(result.toPrecision(15)))
}

function facts(rows: [string, string][]): JobResult {
  return { facts: rows, text: rows.map(([label, text]) => `${label}: ${text}`).join('\n') }
}

function mean(values: readonly number[]) {
  // Every finite binary64 value is an integer multiple of 2⁻¹⁰⁷⁴.
  const bits = new DataView(new ArrayBuffer(8))
  const hiddenBit = 1n << 52n
  let sum = 0n
  for (const value of values) {
    bits.setFloat64(0, value)
    const binary = bits.getBigUint64(0)
    const exponent = (binary >> 52n) & 0x7ffn
    const fraction = binary & (hiddenBit - 1n)
    const units = exponent === 0n ? fraction : (hiddenBit | fraction) << (exponent - 1n)
    sum += value < 0 ? -units : units
  }
  if (sum === 0n) return 0
  const magnitude = sum < 0n ? -sum : sum
  const count = BigInt(values.length)
  const shift = Math.max(0, (magnitude / count).toString(2).length - 53)
  const divisor = count << BigInt(shift)
  let rounded = magnitude / divisor
  const twiceRemainder = 2n * (magnitude % divisor)
  if (twiceRemainder > divisor || (twiceRemainder === divisor && rounded % 2n === 1n)) rounded++
  if (!rounded)
    throw new Error('The result is too close to zero to represent. Scale the inputs and try again.')
  return (sum < 0n ? -1 : 1) * Number(rounded) * 2 ** (shift - 1074)
}

export function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b]
  return a < 0n ? -a : a
}

function ratio(a: bigint, b: bigint) {
  if (!b) throw new Error('The second value must be nonzero.')
  const sign = b < 0n ? -1n : 1n
  const divisor = gcd(a, b)
  return `${(a * sign) / divisor}:${(b * sign) / divisor}`
}

function scientific(options: Options) {
  const a = parse(options.a, 'the first value')
  switch (options.operation) {
    case 'sqrt':
      return Math.sqrt(a)
    case 'log':
      return Math.log(a)
    case 'sin':
      return Math.sin(((a % 360) * Math.PI) / 180)
    case 'cos':
      return Math.cos(((a % 360) * Math.PI) / 180)
    case 'tan':
      return Math.abs(a % 180) === 90 ? NaN : Math.tan(((a % 360) * Math.PI) / 180)
  }
  const b = parse(options.b, 'the second value')
  switch (options.operation) {
    case 'add':
      return a + b
    case 'subtract':
      return a - b
    case 'multiply':
      return a * b
    case 'divide':
      return a / b
    default:
      return a ** b
  }
}

function dateOnly(text: string) {
  return isoDate(text + 'T00:00:00Z')
}

function addMonthsClamped(from: Date, months: number) {
  const result = new Date(from.getTime())
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months + 1, 0)
  result.setUTCDate(Math.min(result.getUTCDate(), from.getUTCDate()))
  return result
}

function calendarAge(start: Date, end: Date): JobResult {
  if (start > end) throw new Error('The as-of date must be on or after the birth date.')
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
  if (addMonthsClamped(start, months) > end) months--
  const remainder = (end.getTime() - addMonthsClamped(start, months).getTime()) / day
  return facts([
    ['Years', String(Math.floor(months / 12))],
    ['Months', String(months % 12)],
    ['Days', String(remainder)],
  ])
}

export const process: Processor = (id, { options }) => {
  switch (id) {
    case 'scientific':
      return { text: value(scientific(options)) }
    case 'percentage': {
      const a = parse(options.a, 'the first value')
      const b = parse(options.b, 'the second value')
      if (options.operation === 'of') return { text: value((a / 100) * b) }
      const result = options.operation === 'share' ? (a / b) * 100 : ((b - a) / Math.abs(a)) * 100
      return { text: `${value(result)}%` }
    }
    case 'unit-converter': {
      const from = Object.hasOwn(units, options.from) ? units[options.from] : undefined
      const to = Object.hasOwn(units, options.to) ? units[options.to] : undefined
      if (!from || !to || from[0] !== to[0])
        throw new Error('Choose two units in the same measurement group.')
      return { text: `${value(parse(options.value, 'a value') * (from[1] / to[1]))} ${options.to}` }
    }
    case 'data-storage': {
      if (!Object.hasOwn(storage, options.from) || !Object.hasOwn(storage, options.to))
        throw new Error('Choose supported storage units.')
      return {
        text: `${value(parse(options.value, 'a value', 0) * (storage[options.from] / storage[options.to]))} ${options.to}`,
      }
    }
    case 'temperature': {
      const input = parse(options.value, 'a temperature')
      const celsius =
        options.from === 'K' ? input - 273.15 : options.from === '°F' ? (input - 32) * (5 / 9) : input
      if (celsius < -273.15 - 1e-10) throw new Error('Temperatures below absolute zero are out of range.')
      const result =
        options.to === 'K'
          ? Math.max(0, celsius + 273.15)
          : options.to === '°F'
            ? celsius * 1.8 + 32
            : celsius
      return { text: `${value(result)} ${options.to}` }
    }
    case 'time-zone': {
      const time = isoDate(options.date)
      const formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: options.zone.trim(),
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'longOffset',
      }).format(time)
      return facts([
        ['Local time', formatted],
        ['UTC instant', time.toISOString()],
      ])
    }
    case 'date-difference': {
      const days = (dateOnly(options.end).getTime() - dateOnly(options.start).getTime()) / day
      return facts([
        ['Calendar days', String(days)],
        ['Weeks', value(days / 7)],
      ])
    }
    case 'age-calculator': {
      const now = new Date()
      const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      return calendarAge(dateOnly(options.start), dateOnly(options.end.trim() || localToday))
    }
    case 'ratio-calculator': {
      if (![options.a, options.b].every((input) => /^[+-]?\d+$/.test(input?.trim())))
        throw new Error('Enter two whole numbers.')
      return { text: ratio(BigInt(options.a), BigInt(options.b)) }
    }
    case 'aspect-ratio': {
      const width = number(options.width, 'width', 1, Number.MAX_SAFE_INTEGER)
      const height = number(options.height, 'height', 1, Number.MAX_SAFE_INTEGER)
      const target = number(options.target, 'target width', 1, Number.MAX_SAFE_INTEGER)
      return facts([
        ['Ratio', ratio(BigInt(width), BigInt(height))],
        ['Scaled height', value(target * (height / width))],
      ])
    }
    case 'average': {
      const list = options.text
        .trim()
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map((input) => {
          const parsed = parse(input, 'a number')
          if (
            !parsed &&
            /^[+-]?[.\d]+(?:e[+-]?\d+)?$/i.test(input) &&
            /[1-9]/.test(input.split(/e/i, 1)[0])
          ) {
            throw new Error('An input is too close to zero to represent. Scale the inputs and try again.')
          }
          return parsed
        })
        .sort((a, b) => a - b)
      if (!list.length) throw new Error('Enter at least one number.')
      const count = list.length
      const middle = Math.floor(count / 2)
      const median = count % 2 ? list[middle] : mean(list.slice(middle - 1, middle + 1))
      return facts([
        ['Count', String(count)],
        ['Mean', String(mean(list))],
        ['Median', String(median)],
        ['Minimum', String(list[0])],
        ['Maximum', String(list[count - 1])],
      ])
    }
    default:
      throw new Error('Unknown calculator.')
  }
}
