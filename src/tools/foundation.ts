import type { Options, Processor } from '../engine/types'
import { number } from '../engine/validation'

const encoder = new TextEncoder()
const lines = (text: string) => text.split(/\r\n?|\n/)
const wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function bytesToBase64(bytes: Uint8Array) {
  const chunks: string[] = []
  for (let start = 0; start < bytes.length; start += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(start, start + 8192)))
  }
  return btoa(chunks.join(''))
}

export function base64ToBytes(text: string) {
  try {
    return Uint8Array.from(atob(text.replace(/[ \t\r\n]/g, '')), (char) => char.charCodeAt(0))
  } catch {
    throw new Error('Enter valid standard Base64 text.')
  }
}

function base64(text: string, mode: string) {
  if (mode !== 'decode') return bytesToBase64(encoder.encode(text))
  const bytes = base64ToBytes(text)
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch {
    throw new Error('The decoded bytes are not valid UTF-8 text.')
  }
}

export function isoDate(value: string) {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/i.exec(
      value,
    )
  if (!match) throw new Error('Enter an ISO date and time with a time zone, such as 2024-01-01T12:00:00Z.')
  const [, year, month, day] = match
  const calendar = new Date(`${year}-${month}-${day}T00:00:00Z`)
  if (!Number.isFinite(calendar.getTime()) || calendar.getUTCDate() !== Number(day))
    throw new Error('Enter a valid calendar date.')
  return new Date(value)
}

function timestamp(text: string, mode: string) {
  if (mode === 'iso') {
    const ms = isoDate(text.trim()).getTime()
    return {
      facts: [
        ['Unix seconds', String(ms / 1000)],
        ['Unix milliseconds', String(ms)],
      ] as [string, string][],
      text: String(ms / 1000),
    }
  }
  const limit = mode === 'seconds' ? 8.64e12 : 8.64e15
  const value = number(text, 'a timestamp', -limit, limit, false)
  // Shift decimal seconds before parsing. Multiplying binary64 1.001 by
  // 1000 gives 1000.999..., which Date truncates to the wrong millisecond.
  const seconds =
    mode === 'seconds' && value !== 0 && /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:e([+-]?\d+))?$/i.exec(text.trim())
  const ms = seconds
    ? Number(seconds[1] + 'e' + (Number(seconds[2] ?? 0) + 3))
    : mode === 'seconds'
      ? value * 1000
      : value
  return { text: new Date(ms).toISOString() }
}

function convertCase(text: string, mode: string) {
  switch (mode) {
    case 'lower':
      return text.toLowerCase()
    case 'title':
      return text
        .toLowerCase()
        .replace(
          /(^|[^\p{L}\p{M}])(\p{L})/gu,
          (_, prefix: string, char: string) => prefix + char.toUpperCase(),
        )
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^|[.!?]\s+|\n)(\p{L})/gu, (_, prefix: string, char: string) => prefix + char.toUpperCase())
    case 'toggle':
      return Array.from(text, (char) =>
        char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase(),
      ).join('')
    default:
      return text.toUpperCase()
  }
}

function cleanup(text: string, mode: string) {
  switch (mode) {
    case 'blank':
      return lines(text)
        .filter((line) => line.trim() !== '')
        .join('\n')
    case 'collapse':
      return text.replace(/[^\S\r\n]+/g, ' ')
    case 'all':
      return text.replace(/\s/gu, '')
    default:
      return lines(text)
        .map((line) => line.trim())
        .join('\n')
  }
}

function wordCounter(text: string) {
  let count = 0
  for (const item of wordSegmenter.segment(text)) if (item.isWordLike) count++
  let characters = 0
  const graphemes = graphemeSegmenter.segment(text)[Symbol.iterator]()
  while (!graphemes.next().done) characters++
  const facts: [string, string][] = [
    ['Words', String(count)],
    ['Characters', String(characters)],
    ['Lines', String(text ? lines(text).length : 0)],
    ['Reading time', count ? `${Math.ceil(count / 225)} min` : '0 min'],
  ]
  return { facts, text: facts.map(([label, value]) => `${label}: ${value}`).join('\n') }
}

// Validate before formatting and preserve number tokens, escaped strings, and duplicate keys.
export function jsonTokens(text: string) {
  return text.match(/"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s{}[\],:]+/g) ?? []
}

export function formatJson(text: string, indent = 0) {
  JSON.parse(text)
  const tokens = jsonTokens(text)
  if (!indent) return tokens.join('')
  let depth = 0
  const newline = () => '\n' + ' '.repeat(depth * indent)
  const output: string[] = []
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    if (token === '{' || token === '[') {
      const closing = token === '{' ? '}' : ']'
      if (tokens[index + 1] === closing) {
        output.push(token, closing)
        index++
      } else {
        depth++
        output.push(token, newline())
      }
    } else if (token === '}' || token === ']') {
      depth--
      output.push(newline(), token)
    } else if (token === ',') output.push(token, newline())
    else if (token === ':') output.push(': ')
    else output.push(token)
  }
  return output.join('')
}

function findReplace(text: string, options: Options) {
  if (!options.find) throw new Error('Enter text to find.')
  return text.replaceAll(options.find, () => options.replace ?? '')
}

export const process: Processor = (id, { options }) => {
  const { text = '', mode = '' } = options
  switch (id) {
    case 'json-formatter':
      return { text: formatJson(text, number(options.indent, 'indentation', 1, 8)) }
    case 'json-validator': {
      JSON.parse(text)
      return { text: 'Valid JSON.' }
    }
    case 'json-minifier':
      return { text: formatJson(text) }
    case 'base64':
      return { text: base64(text, mode) }
    case 'url-encoder': {
      try {
        return { text: mode === 'decode' ? decodeURIComponent(text) : encodeURIComponent(text) }
      } catch {
        throw new Error('Check for incomplete percent escapes or invalid Unicode.')
      }
    }
    case 'unix-timestamp':
      return timestamp(text, mode)
    case 'uuid-generator': {
      if (!crypto.randomUUID) throw new Error('UUID generation requires HTTPS or localhost.')
      const count = number(options.count, 'a UUID count', 1, Number.MAX_SAFE_INTEGER)
      return { text: Array.from({ length: count }, () => crypto.randomUUID()).join('\n') }
    }
    case 'word-counter':
      return wordCounter(text)
    case 'case-converter':
      return { text: convertCase(text, mode) }
    case 'line-dedupe': {
      const seen = new Set<string>()
      return {
        text: lines(text)
          .filter((line) => {
            const key = options.ignore === 'true' ? line.toLowerCase() : line
            if (seen.has(key)) return false
            seen.add(key)
            return true
          })
          .join('\n'),
      }
    }
    case 'sort-lines': {
      const collator = new Intl.Collator(undefined, { numeric: mode === 'natural' })
      const sorted = lines(text).sort(collator.compare)
      if (mode === 'descending') sorted.reverse()
      return { text: sorted.join('\n') }
    }
    case 'find-replace':
      return { text: findReplace(text, options) }
    case 'text-cleaner':
      return { text: cleanup(text, mode) }
    case 'line-numbering': {
      const input = lines(text)
      const start = number(options.start, 'a starting number', 0, Number.MAX_SAFE_INTEGER - input.length + 1)
      return {
        text: input.map((line, index) => `${start + index}${options.separator ?? '. '}${line}`).join('\n'),
      }
    }
    case 'unicode-inspector':
      return {
        text: Array.from(text, (char) => {
          const code = char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
          const bytes = Array.from(encoder.encode(char), (byte) =>
            byte.toString(16).toUpperCase().padStart(2, '0'),
          ).join(' ')
          return `U+${code}\t${JSON.stringify(char)}\t${bytes}`
        }).join('\n'),
      }
    default:
      throw new Error('Unknown text utility.')
  }
}
