import type { JobResult, JsonNode, Processor } from '../engine/types'
import { base64ToBytes, formatJson, jsonTokens } from './foundation'
import { number } from '../engine/validation'

function jsonTree(text: string): JsonNode {
  JSON.parse(text)
  const tokens = jsonTokens(text)
  let index = 0
  function visit(): JsonNode {
    const token = tokens[index++]
    if (token !== '{' && token !== '[') return { value: token }
    const object = token === '{'
    const close = object ? '}' : ']'
    const children: [string, JsonNode][] = []
    while (tokens[index] !== close) {
      const label = object ? (JSON.parse(tokens[index++]) as string) : String(children.length)
      if (object) index++
      children.push([label, visit()])
      if (tokens[index] === ',') index++
    }
    index++
    return { type: object ? 'object' : 'array', children }
  }
  return visit()
}

function integerBetween(text: string, source: number, destination: number) {
  const input = text.trim().toLowerCase()
  if (!/^[+-]?[0-9a-z]+$/.test(input)) throw new Error('Enter a signed integer without a radix prefix.')
  const digits = '0123456789abcdefghijklmnopqrstuvwxyz'
  const radix = BigInt(source)
  const sign = input.startsWith('-') ? -1n : 1n
  let result = 0n
  for (const char of input.replace(/^[+-]/, '')) {
    const digit = digits.indexOf(char)
    if (digit >= source) throw new Error(`Digit “${char}” does not belong to base ${source}.`)
    result = result * radix + BigInt(digit)
  }
  return (result * sign).toString(destination)
}

function jwt(text: string): JobResult {
  const parts = text.trim().split('.')
  if (parts.length !== 3 || !parts[0] || !parts[1] || parts.some((part) => /[^\w-]/.test(part)))
    throw new Error('Enter a compact JWT with three Base64URL sections.')
  const part = (encoded: string) =>
    JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(
        base64ToBytes(encoded.replace(/-/g, '+').replace(/_/g, '/')),
      ),
    )
  const header = part(parts[0])
  const payload = part(parts[1])
  if (
    !header ||
    typeof header !== 'object' ||
    Array.isArray(header) ||
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw new Error('JWT headers and claims must be JSON objects.')
  }
  return {
    facts: [
      ['Signature', 'Unverified'],
      ['Algorithm claim', typeof header.alg === 'string' ? header.alg : 'Missing'],
    ],
    text: JSON.stringify({ header, payload }, null, 2),
  }
}

async function csv(id: string, source: string, escape: boolean, choice = 'auto') {
  const { default: papa } = await import('papaparse')
  if (id === 'json-to-csv') {
    const data = jsonTree(source)
    if (!('type' in data) || data.type !== 'array' || !data.children.length)
      throw new Error('Enter a nonempty JSON array of objects.')
    const rows = data.children.map(([, row]) => {
      if (!('type' in row) || row.type !== 'object')
        throw new Error('Enter a nonempty JSON array of objects.')
      // Retain JSON.parse's property ordering and last-value behavior for duplicate keys.
      return Object.fromEntries(row.children)
    })
    const fields = [...new Set(rows.flatMap((row) => Object.keys(row)))]
    if (!fields.length || fields.some((name) => !name.trim())) throw new Error('Use nonempty field names.')
    // Protect textual cells and headers. A validated numeric token is safe to emit verbatim,
    // even when it begins with "-" or is outside the range of JavaScript Number.
    const protectText = (value: string) =>
      escape && /^[=+\-@\t\r\n]/.test(value) ? { toString: () => "'" + value } : value
    const cells = rows.map((row) =>
      fields.map((key) => {
        const node = Object.hasOwn(row, key) ? row[key] : undefined
        if (!node || ('value' in node && node.value === 'null')) return ''
        if (!('value' in node)) throw new Error('CSV conversion supports only scalar values.')
        return node.value.startsWith('"') ? protectText(JSON.parse(node.value) as string) : node.value
      }),
    )
    return papa.unparse([fields.map(protectText), ...cells], { quotes: (value) => typeof value === 'object' })
  }
  const separators = new Map([
    ['comma', ','],
    ['semicolon', ';'],
    ['tab', '\t'],
  ])
  let delimiter = separators.get(choice)
  if (choice === 'auto') {
    // Only the header defines the schema. Never guess a different separator
    // to make a malformed data row appear valid.
    const candidates = [...separators.values()].filter((value) => {
      const header = papa.parse<string[]>(source, { delimiter: value, preview: 1, skipEmptyLines: true })
      return header.data[0]?.length > 1 && !header.errors.length
    })
    if (candidates.length > 1) throw new Error('Ambiguous CSV header. Select a delimiter.')
    delimiter = candidates[0] ?? ','
  }
  if (!delimiter) throw new Error('Select a supported CSV delimiter.')
  const parsed = papa.parse<string[]>(source, { delimiter, skipEmptyLines: true })
  if (parsed.errors.length) throw new Error(parsed.errors[0].message)
  const [head, ...rows] = parsed.data
  if (!head?.length || new Set(head).size !== head.length || head.some((key) => !key.trim()))
    throw new Error('Use unique, nonempty column names in the first row.')
  if (rows.some((row) => row.length !== head.length))
    throw new Error('Each CSV record must have the same number of values as the header.')
  return JSON.stringify(
    rows.map((row) => Object.fromEntries(head.map((key, index) => [key, row[index]]))),
    null,
    2,
  )
}

async function yaml(source: string, mode: string): Promise<JobResult> {
  const { parseDocument, stringify } = await import('yaml')
  if (mode === 'toYaml') {
    const document = parseDocument(formatJson(source), { intAsBigInt: true, schema: 'core' })
    if (document.errors.length) throw new Error(document.errors[0].message)
    return { text: stringify(document.toJS({ maxAliasCount: 100 })), extension: 'yaml' }
  }
  const document = parseDocument(source, {
    intAsBigInt: true,
    schema: 'core',
    strict: true,
    uniqueKeys: true,
  })
  if (document.errors.length || document.warnings.length)
    throw new Error((document.errors[0] ?? document.warnings[0]).message)
  if (mode === 'toJson') {
    const data: unknown = document.toJS({ maxAliasCount: 100 })
    const text = JSON.stringify(
      data,
      (_, value: unknown) => {
        if (typeof value === 'bigint') {
          const numeric = Number(value)
          if (!Number.isSafeInteger(numeric))
            throw new Error('Quote large YAML integers before converting to JSON to preserve them exactly.')
          return numeric
        }
        if (typeof value === 'number' && !Number.isFinite(value))
          throw new Error('JSON cannot represent infinite values or NaN.')
        return value
      },
      2,
    )
    return { text, extension: 'json' }
  }
  return { text: document.toString(), extension: 'yaml' }
}

async function prettier(id: string, source: string, tabWidth: number) {
  const { format } = await import('prettier/standalone')
  if (id === 'html-format')
    return format(source, {
      parser: 'html',
      plugins: [await import('prettier/plugins/html')],
      tabWidth,
      htmlWhitespaceSensitivity: 'strict',
    })
  if (id === 'css-format')
    return format(source, { parser: 'css', plugins: [await import('prettier/plugins/postcss')], tabWidth })
  if (id === 'xml-format')
    return format(source, {
      parser: 'xml',
      plugins: [(await import('@prettier/plugin-xml')).default],
      tabWidth,
      xmlWhitespaceSensitivity: 'strict',
    })
  return format(source, {
    parser: 'babel',
    plugins: [await import('prettier/plugins/babel'), await import('prettier/plugins/estree')],
    tabWidth,
  })
}

export const process: Processor = async (id, { options }) => {
  const source = options.text ?? ''
  switch (id) {
    case 'json-tree':
      return { tree: jsonTree(source), text: formatJson(source, 2) }
    case 'number-base':
      return {
        text: integerBetween(
          source,
          number(options.from, 'an input base', 2, 36),
          number(options.to, 'an output base', 2, 36),
        ),
      }
    case 'jwt-inspector':
      return jwt(source)
    case 'json-to-csv':
    case 'csv-to-json':
      return { text: await csv(id, source, options.spreadsheet === 'true', options.delimiter) }
    case 'yaml-convert':
      return yaml(source, options.mode)
    case 'xml-format': {
      const { SaxesParser } = await import('saxes')
      const parser = new SaxesParser({ xmlns: true })
      parser.on('doctype', () => {
        throw new Error('DTD declarations are not supported.')
      })
      parser.write(source).close()
      return options.mode === 'format'
        ? { text: await prettier(id, source, number(options.indent, 'indentation', 1, 8)), extension: 'xml' }
        : { text: 'Well-formed XML.' }
    }
    case 'html-format':
    case 'css-format':
    case 'js-format':
      return { text: await prettier(id, source, number(options.indent, 'indentation', 1, 8)) }
    case 'sql-format': {
      const { format } = await import('sql-formatter')
      const language =
        (['postgresql', 'mysql', 'sqlite'].find((dialect) => dialect === options.dialect) as
          'postgresql' | 'mysql' | 'sqlite' | undefined) ?? 'sql'
      return {
        text: format(source, {
          language,
          tabWidth: number(options.indent, 'indentation', 1, 8),
          keywordCase: 'upper',
        }),
      }
    }
    case 'regex-test': {
      if (!options.pattern) throw new Error('Enter a regular expression pattern.')
      const expression = new RegExp(options.pattern, options.flags ?? '')
      const append = (match: RegExpMatchArray) => ({
        index: match.index,
        match: match[0],
        captures: match.slice(1),
        named: match.groups,
      })
      const matches = expression.global
        ? Array.from(source.matchAll(expression), append)
        : (() => {
            const match = source.match(expression)
            return match ? [append(match)] : []
          })()
      return { facts: [['Matches', String(matches.length)]], text: JSON.stringify(matches, null, 2) }
    }
    case 'text-diff': {
      const before = options.before ?? ''
      const after = options.after ?? ''
      if (before === after) return { text: 'No differences found.' }
      const { createTwoFilesPatch } = await import('diff')
      return { text: createTwoFilesPatch('before', 'after', before, after) }
    }
    case 'html-entities': {
      const { decodeHTML, escapeAttribute } = await import('entities')
      return {
        text:
          options.mode === 'decode'
            ? decodeHTML(source)
            : escapeAttribute(source).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;'),
      }
    }
    case 'markdown-preview': {
      const { marked } = await import('marked')
      return { text: source, markdown: await marked.parse(source) }
    }
    default:
      throw new Error('Unknown developer utility.')
  }
}
