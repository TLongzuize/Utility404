// Public contract. No imports from the host and no executable package format.
export const apiVersion = 1
export const maxPackageBytes = 65536
export const operations = [
  'trim',
  'lines.unique',
  'lines.sort',
  'lines.nonempty',
  'json.stringifyLines',
  'percent.fraction',
  'text.nfc',
  'lines.number',
] as const
export type Operation = (typeof operations)[number]
export type Localized = { en: string; vi: string }
export type Definition = {
  schema: 1
  api: 1
  kind: 'text-pipeline'
  id: string
  version: string
  author: string
  license: string
  name: Localized
  description: Localized
  permissions: ['input.text', 'output.text']
  steps: Operation[]
}
export type Bundle = { definition: Definition; sha256: string }
const bytes = (s: string) => new TextEncoder().encode(s)
export function assertId(id: unknown): asserts id is string {
  if (typeof id !== 'string' || id.length > 80 || !/^([a-z][a-z0-9-]*\.){1,4}[a-z][a-z0-9-]*$/.test(id))
    throw Error('plugin.invalid')
}
function exact(input: unknown, fields: string[]): asserts input is Record<string, unknown> {
  if (
    !input ||
    typeof input !== 'object' ||
    Object.getPrototypeOf(input) !== Object.prototype ||
    Object.keys(input).length !== fields.length ||
    fields.some((f) => !Object.hasOwn(input, f))
  )
    throw Error('plugin.invalid')
}
function label(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.length > 320 || /[<>\p{Cc}\p{Cf}]/u.test(value))
    throw Error('plugin.invalid')
}
export function validate(d: unknown): asserts d is Definition {
  exact(d, [
    'schema',
    'api',
    'kind',
    'id',
    'version',
    'author',
    'license',
    'name',
    'description',
    'permissions',
    'steps',
  ])
  assertId(d.id)
  if (d.schema !== 1 || d.api !== apiVersion || d.kind !== 'text-pipeline') throw Error('plugin.incompatible')
  if (
    typeof d.version !== 'string' ||
    !/^(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/.test(d.version)
  )
    throw Error('plugin.invalid')
  label(d.author)
  label(d.license)
  for (const field of [d.name, d.description]) {
    exact(field, ['en', 'vi'])
    label(field.en)
    label(field.vi)
  }
  if (JSON.stringify(d.permissions) !== '["input.text","output.text"]') throw Error('plugin.denied')
  if (
    !Array.isArray(d.steps) ||
    d.steps.length < 1 ||
    d.steps.length > 16 ||
    !d.steps.every((s) => operations.includes(s))
  )
    throw Error('plugin.denied')
}
export async function pack(definition: unknown): Promise<Bundle> {
  validate(definition)
  if (!globalThis.crypto?.subtle) throw Error('plugin.crypto')
  const hash = await crypto.subtle.digest('SHA-256', bytes(JSON.stringify(definition)))
  return {
    definition,
    sha256: Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join(''),
  }
}
export async function inspect(raw: string): Promise<Bundle> {
  if (raw.length > maxPackageBytes || bytes(raw).length > maxPackageBytes) throw Error('plugin.large')
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw Error('plugin.invalid')
  }
  exact(data, ['definition', 'sha256'])
  if (JSON.stringify(data) !== raw.trim()) throw Error('plugin.invalid')
  const verified = await pack(data.definition)
  if (verified.sha256 !== data.sha256) throw Error('plugin.corrupt')
  return verified
}
export function newer(candidate: string, current: string) {
  const version = current.split('.').map(Number)
  for (const [i, n] of candidate.split('.').map(Number).entries()) if (n !== version[i]) return n > version[i]
  return false
}
export function transform(definition: Definition, input: string): string {
  validate(definition)
  if (typeof input !== 'string') throw Error('plugin.invalid')
  let text = input
  const bound = (value: string) => {
    if (value.length > 1048576) throw Error('plugin.large')
    return value
  }
  for (const op of definition.steps) {
    bound(text)
    if (op === 'trim') text = text.trim()
    else if (op === 'text.nfc') text = text.normalize('NFC')
    else if (op === 'percent.fraction') {
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(text)) throw Error('plugin.percent')
      const result = Number(text.replace(/%$/, '')) / 100
      if (!Number.isFinite(result)) throw Error('plugin.percent')
      text = String(result)
    } else {
      const rows = text.split(/\r\n?|\n/)
      if (rows.length > 50000) throw Error('plugin.large')
      switch (op) {
        case 'lines.nonempty':
          text = rows.filter((s) => s.trim()).join('\n')
          break
        case 'lines.unique':
          text = [...new Set(rows)].join('\n')
          break
        case 'lines.sort':
          text = rows.sort().join('\n')
          break
        case 'lines.number':
          text = rows.map((r, i) => i + 1 + '. ' + r).join('\n')
          break
        case 'json.stringifyLines':
          text = JSON.stringify(rows)
          break
        default:
          throw Error('plugin.denied')
      }
    }
  }
  return bound(text)
}
