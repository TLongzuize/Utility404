import type { JobResult, JsonNode, Processor } from '../engine/types'
import { base64ToBytes, formatJson, jsonTokens } from './foundation'
import { memoryIssue } from '../engine/memory'
import { userError } from '../engine/messages'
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
    // A short input with disjoint keys can expand to billions of separators.
    // Reserve for the row strings, joined output and transfer before expanding.
    const separators = (fields.length + 1) * rows.length
    if (memoryIssue(6 * separators + 8 * source.length))
      throw userError('The CSV would be too large. Use fewer rows or fewer distinct column names.')
    const columns = new Map(fields.map((name, i) => [name, i]))
    // An empty physical line is skipped on import. A quoted empty cell is data.
    const empty = fields.length === 1 ? '""' : ''
    const textCell = (value: string, quote = false) => {
      if (!value) return empty
      if (escape && /^[=+\-@\t\r\n]/.test(value)) return papa.unparse([["'" + value]], { quotes: true })
      return papa.unparse([[value]], { quotes: quote })
    }
    // Quote the whole header if another supported separator occurs in a key.
    // This also keeps a literal "sep=;" from becoming an Excel directive.
    const quoteHeader = fields.some((key) => /[;\t]/.test(key))
    const lines = [fields.map((key) => textCell(key, quoteHeader)).join(',')]
    for (const row of rows) {
      const cells = new Array<string>(fields.length).fill(empty)
      for (const [name, node] of Object.entries(row)) {
        if (!('value' in node)) throw new Error('CSV conversion supports only scalar values.')
        if (node.value === 'null') continue
        // Keep validated number tokens verbatim, including integers above 2^53.
        cells[columns.get(name)!] = node.value.startsWith('"')
          ? textCell(JSON.parse(node.value) as string)
          : node.value
      }
      lines.push(cells.join(','))
    }
    return lines.join('\r\n')
  }
  const separators = new Map([
    ['comma', ','],
    ['semicolon', ';'],
    ['tab', '\t'],
  ])
  let delimiter = separators.get(choice)
  let input = source.replace(/^\uFEFF/, '')
  // Excel's optional first line names a separator. Never consume a quoted
  // header or override a different delimiter explicitly chosen by the user.
  const directive = /^sep=([,;\t])(?:\r\n?|\n)/i.exec(input)
  if (directive && (choice === 'auto' || directive[1] === delimiter)) {
    delimiter = directive[1]
    input = input.slice(directive[0].length)
  } else if (choice === 'auto') {
    // Only the header defines the schema. Never guess a different separator
    // to make a malformed data row appear valid.
    const candidates = [...separators.values()].filter((value) => {
      const header = papa.parse<string[]>(input, { delimiter: value, preview: 1, skipEmptyLines: true })
      return header.data[0]?.length > 1 && !header.errors.length
    })
    if (candidates.length > 1) throw new Error('Ambiguous CSV header. Select a delimiter.')
    delimiter = candidates[0] ?? ','
  }
  if (!delimiter) throw new Error('Select a supported CSV delimiter.')
  // Papa's skipEmptyLines also discards a quoted empty field. Check the
  // physical record using the parser cursor, so newlines in quotes stay intact.
  const records: string[][] = []
  let start = 0
  papa.parse<string[]>(input, {
    delimiter,
    step({ data, meta, errors }) {
      if (errors.length) throw new Error(errors[0].message)
      if (data.length !== 1 || data[0] !== '' || input[start] === '"') records.push(data)
      start = meta.cursor
    },
  })
  const [head, ...rows] = records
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

// Compare decimal significands without expanding exponents or treating
// 1.2500 and 1.25 as different numbers.
function decimalToken(token: string) {
  const [mantissa, exponent = '0'] = token.toLowerCase().split('e')
  const [whole, fraction = ''] = mantissa.replace(/^[+-]/, '').split('.')
  const digits = (whole + fraction).replace(/^0+/, '')
  if (!digits) return '0'
  let end = digits.length
  while (digits[end - 1] === '0') end--
  const significant = digits.slice(0, end)
  return significant + 'e' + String(Number(exponent) - fraction.length + digits.length - significant.length)
}

async function yaml(source: string, mode: string): Promise<JobResult> {
  const { parseDocument, stringify, visit } = await import('yaml')
  const document = parseDocument(mode === 'toYaml' ? formatJson(source) : source, {
    intAsBigInt: true,
    schema: 'core',
    strict: true,
    uniqueKeys: true,
  })
  const problem = document.errors[0] ?? document.warnings[0]
  if (problem) {
    const point = problem.linePos?.[0]
    if (!point) throw new Error('Invalid YAML. Check indentation, keys and quoted values.')
    throw userError(
      problem.code === 'DUPLICATE_KEY'
        ? 'Duplicate YAML key at line {line}, column {column}. Rename the key.'
        : 'Invalid YAML at line {line}, column {column}. Check indentation, keys and quoted values.',
      { line: point.line, column: point.col },
    )
  }
  visit(document, {
    Scalar(_, node) {
      if (typeof node.value !== 'number' || !node.source) return
      if (mode === 'format' && /^[+-]?\.(inf|nan)$/i.test(node.source)) return
      if (!Number.isFinite(node.value) || decimalToken(node.source) !== decimalToken(String(node.value)))
        throw new Error('Quote numbers that cannot be converted without losing precision.')
    },
  })
  if (mode === 'toYaml') return { text: stringify(document.toJS({ maxAliasCount: 100 })), extension: 'yaml' }
  if (mode === 'toJson') {
    // Keep typed keys distinct until every nested map can be checked for collisions.
    const data: unknown = document.toJS({ maxAliasCount: 100, mapAsMap: true })
    const text = JSON.stringify(
      data,
      (_, value: unknown) => {
        if (value instanceof Map) {
          const record: Record<string, unknown> = Object.create(null)
          for (const [key, item] of value) {
            if (key !== null && typeof key === 'object')
              throw new Error('Use simple YAML keys before converting to JSON.')
            const label = String(key)
            if (Object.hasOwn(record, label))
              throw new Error('Two YAML keys become the same JSON key. Rename one before converting.')
            record[label] = item
          }
          return record
        }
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
