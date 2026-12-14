import type { Category, Field, Pack, Tool } from '../engine/types'
import legacyVersions from '../../catalog/legacy-versions.json'
export function stableVersion(v: unknown): v is string {
  return (
    typeof v === 'string' &&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v) &&
    v.split('.').every((n) => Number.isSafeInteger(Number(n)))
  )
}

export const categories: Record<Category, { name: string; icon: string; description: string }> = {
  pdf: { name: 'PDF Tools', icon: 'pdf', description: 'Organize and transform PDF documents.' },
  image: { name: 'Image Tools', icon: 'image', description: 'Edit, convert and inspect your images.' },
  audio: { name: 'Audio Tools', icon: 'audio', description: 'Trim, combine and transform recordings.' },
  video: { name: 'Video Tools', icon: 'video', description: 'Inspect videos and extract still frames.' },
  files: { name: 'File & Archive', icon: 'files', description: 'Organize, compare and package files.' },
  developer: {
    name: 'Developer Tools',
    icon: 'code',
    description: 'Format, validate and convert structured data.',
  },
  text: { name: 'Text Tools', icon: 'text', description: 'Count, clean and reshape text.' },
  security: {
    name: 'Security & Privacy',
    icon: 'shield',
    description: 'Generate secrets and verify file integrity.',
  },
  design: { name: 'Web & Design', icon: 'design', description: 'Build palettes and generate web assets.' },
  calculators: {
    name: 'Calculators',
    icon: 'calculator',
    description: 'Calculate and convert everyday quantities.',
  },
}

type Details = Pick<Tool, 'id' | 'name' | 'description' | 'category' | 'icon'> &
  Partial<Omit<Tool, 'id' | 'name' | 'description' | 'category' | 'icon'>>

export function define(details: Details): Tool {
  const version = details.version ?? legacyVersions[details.id as keyof typeof legacyVersions]
  if (!stableVersion(version)) throw Error('Missing or invalid tool version ' + details.id)
  return {
    keywords: [],
    inputFormats: ['Text'],
    outputFormats: ['Text'],
    engine: 'foundation',
    browser: 'Module workers in a current browser.',
    offline: 'after-load',
    accessibility: 'Keyboard-accessible inputs and announced processing results.',
    validation: 'Rejects malformed input with an error message.',
    limitations: 'Input and output are held in device memory.',
    status: 'stable',
    fields: [],
    ...details,
    version,
  }
}

export const textInput: Field = {
  id: 'text',
  label: 'Input text',
  type: 'textarea',
  placeholder: 'Paste or type your text here…',
}
export const select = (
  id: string,
  label: string,
  options: NonNullable<Field['options']>,
  initial?: string,
): Field => ({
  id,
  label,
  type: 'select',
  options,
  initial: initial ?? (typeof options[0] === 'string' ? options[0] : options[0][0]),
})
export const field = (
  id: string,
  label: string,
  initial = '',
  type: Field['type'] = 'text',
  help?: string,
): Field => ({ id, label, type, initial, help })
export const numeric = (
  id: string,
  label: string,
  initial: number,
  min = 0,
  max?: number,
  step = '1',
): Field => ({ id, label, type: 'number', initial: String(initial), min, max, step })
export const packTool = (engine: Pack, details: Details) => define({ ...details, engine })

const json = { ...textInput, label: 'JSON input', placeholder: '{ "key": "value" }' }
const jsonSample = { text: '{"project":"Utility404","local":true,"tools":["text","developer"]}' }
const sampleText = { text: 'Utility404 keeps your files on your device.\nEvery small task has a place here.' }
const encoding = select('mode', 'Operation', [
  ['encode', 'Encode'],
  ['decode', 'Decode'],
])

export const foundationTools = [
  define({
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Beautify JSON with readable indentation.',
    category: 'developer',
    icon: 'braces',
    keywords: ['beautify', 'pretty print'],
    fields: [json, numeric('indent', 'Spaces per level', 2, 1, 8)],
    sample: jsonSample,
    inputFormats: ['JSON'],
    outputFormats: ['JSON'],
    outputExtension: 'json',
  }),
  define({
    id: 'json-validator',
    name: 'JSON Validator',
    description: 'Check JSON syntax and spot parsing errors.',
    category: 'developer',
    icon: 'braces',
    fields: [json],
    sample: jsonSample,
    inputFormats: ['JSON'],
  }),
  define({
    id: 'json-minifier',
    name: 'JSON Minifier',
    description: 'Remove extra whitespace from JSON.',
    category: 'developer',
    icon: 'braces',
    fields: [json],
    sample: jsonSample,
    inputFormats: ['JSON'],
    outputFormats: ['JSON'],
    outputExtension: 'json',
  }),
  define({
    id: 'base64',
    name: 'Base64 Encoder / Decoder',
    description: 'Convert UTF-8 text to Base64 and back.',
    category: 'developer',
    icon: 'binary',
    keywords: ['base 64', 'encoding'],
    fields: [textInput, encoding],
    sample: sampleText,
    limitations:
      'Decoding expects standard Base64 containing valid UTF-8 text. Encoding does not provide confidentiality.',
  }),
  define({
    id: 'url-encoder',
    name: 'URL Encoder / Decoder',
    description: 'Encode or decode URL components.',
    category: 'developer',
    icon: 'link',
    keywords: ['percent encoding', 'uri'],
    fields: [textInput, encoding],
    sample: { text: 'Utility404 / local tools?' },
    limitations: 'Encodes individual URL components. The decode operation preserves literal plus signs.',
  }),
  define({
    id: 'unix-timestamp',
    name: 'Unix Timestamp Converter',
    description: 'Convert Unix seconds or milliseconds to UTC, and back.',
    category: 'developer',
    icon: 'clock',
    fields: [
      field('text', 'Timestamp or ISO date', '1704067200'),
      select('mode', 'Conversion', [
        ['seconds', 'Unix seconds → UTC'],
        ['milliseconds', 'Unix milliseconds → UTC'],
        ['iso', 'ISO date with offset → Unix'],
      ]),
    ],
    validation: 'ISO dates must include a time and explicit offset. Results use UTC.',
  }),
  define({
    id: 'uuid-generator',
    name: 'UUID Generator',
    description: 'Generate random, standards-based version 4 UUIDs.',
    category: 'developer',
    icon: 'binary',
    fields: [numeric('count', 'Number of UUIDs', 5, 1)],
    keywords: ['guid', 'identifier', 'random'],
    browser: 'Secure-context Web Crypto in a module worker.',
  }),
  define({
    id: 'word-counter',
    name: 'Word Counter',
    description: 'Count words, characters, lines and estimated reading time.',
    category: 'text',
    icon: 'text',
    keywords: ['character counter', 'reading time', 'length'],
    fields: [textInput],
    sample: sampleText,
    limitations:
      'Reading time assumes 225 words per minute. Word boundaries follow the browser’s Unicode language support.',
  }),
  define({
    id: 'case-converter',
    name: 'Case Converter',
    description: 'Switch between uppercase, lowercase, title case and more.',
    category: 'text',
    icon: 'case',
    fields: [
      textInput,
      select('mode', 'Output case', [
        ['upper', 'UPPERCASE'],
        ['lower', 'lowercase'],
        ['title', 'Title Case'],
        ['sentence', 'Sentence case'],
        ['toggle', 'tOGGLE cASE'],
      ]),
    ],
    sample: sampleText,
  }),
  define({
    id: 'line-dedupe',
    name: 'Remove Duplicate Lines',
    description: 'Keep the first occurrence of each unique line.',
    category: 'text',
    icon: 'list',
    fields: [textInput, field('ignore', 'Ignore letter case', '', 'checkbox')],
    sample: { text: 'pdf\nimage\ntext\npdf\nimage' },
  }),
  define({
    id: 'sort-lines',
    name: 'Sort Lines',
    description: 'Sort lines naturally or alphabetically in either direction.',
    category: 'text',
    icon: 'sort',
    fields: [
      textInput,
      select('mode', 'Order', [
        ['ascending', 'Ascending'],
        ['descending', 'Descending'],
        ['natural', 'Natural (1, 2, 10)'],
      ]),
    ],
    sample: { text: 'Page 10\nPage 2\nPage 1' },
  }),
  define({
    id: 'find-replace',
    name: 'Find and Replace',
    description: 'Replace every occurrence of a literal phrase.',
    category: 'text',
    icon: 'search',
    fields: [textInput, field('find', 'Find'), field('replace', 'Replace with')],
    sample: { text: 'Hello world! Hello again.', find: 'Hello', replace: 'Welcome' },
  }),
  define({
    id: 'text-cleaner',
    name: 'Whitespace Cleaner',
    description: 'Trim lines, collapse spaces or remove blank lines.',
    category: 'text',
    icon: 'sparkles',
    fields: [
      textInput,
      select('mode', 'Cleanup', [
        ['trim', 'Trim lines'],
        ['collapse', 'Collapse horizontal whitespace'],
        ['blank', 'Remove blank lines'],
        ['all', 'Remove all whitespace'],
      ]),
    ],
    sample: { text: '   Extra  spacing   \n\n   across  lines   ' },
  }),
  define({
    id: 'line-numbering',
    name: 'Line Numbering',
    description: 'Add sequential numbers to lines of text.',
    category: 'text',
    icon: 'list',
    fields: [textInput, numeric('start', 'Start at', 1, 0), field('separator', 'Separator', '. ')],
    sample: sampleText,
  }),
  define({
    id: 'unicode-inspector',
    name: 'Unicode Inspector',
    description: 'Inspect code points and UTF-8 bytes for any character.',
    category: 'text',
    icon: 'binary',
    fields: [textInput],
    sample: { text: 'Aé界✨' },
  }),
]
