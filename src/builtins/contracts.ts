import type { Category, Field, Tool } from '../engine/types'
import { categories, define, textInput, stableVersion } from '../tools/manifests'

export const toolApi = 1
export type Translation = [string, string]
export type ModuleSpec = {
  api: 1
  version: string
  id: string
  category: Category
  glyph: string
  name: Translation
  description: Translation
  limits: Translation
  keywords: string[]
  fields?: Field[]
  labels?: Record<string, string>
  sample?: Record<string, string>
  files?: Tool['files']
  input: string[]
  output: string
  workflow?: 'text' | 'file-text'
}
export function manifest(s: ModuleSpec): Tool {
  if (
    s.api !== toolApi ||
    !stableVersion(s.version) ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id) ||
    !/^[A-Z]{1,3}$/.test(s.glyph)
  )
    throw Error('Invalid tool manifest ' + s.id)
  if (
    !Object.hasOwn(categories, s.category) ||
    !Array.isArray(s.input) ||
    !s.input.length ||
    !s.input.every((v) => typeof v === 'string' && v.trim()) ||
    !['Text', 'JSON'].includes(s.output) ||
    !Array.isArray(s.keywords) ||
    s.keywords.some((v) => typeof v !== 'string' || !v.trim())
  )
    throw Error('Invalid module capabilities')
  if (s.workflow !== undefined && s.workflow !== 'text' && s.workflow !== 'file-text')
    throw Error('Unrecognized workflow contract')
  if (
    s.files &&
    (!s.files.accept || s.files.min < 1 || (s.files.max !== undefined && s.files.min > s.files.max))
  )
    throw Error('Invalid input types')
  const fields = s.fields ?? (s.files ? [] : [textInput])
  if (new Set(fields.map((f) => f.id)).size !== fields.length) throw Error('Duplicate tool field ' + s.id)
  if (s.workflow === 'file-text' && (!s.files || s.output !== 'Text'))
    throw Error('Invalid document workflow')
  if (s.workflow === 'text' && (s.files || !fields.some((f) => f.id === 'text')))
    throw Error('Invalid workflow input')
  for (const pair of [s.name, s.description, s.limits]) {
    if (pair.length !== 2 || pair.some((s) => typeof s !== 'string' || !s.trim()))
      throw Error('Missing tool translation ' + s.id)
  }
  return define({
    id: s.id,
    version: s.version,
    category: s.category,
    name: s.name[0],
    description: s.description[0],
    limitations: s.limits[0],
    keywords: s.keywords,
    icon: s.category,
    engine: 'modules',
    inputFormats: s.input,
    outputFormats: [s.output],
    outputExtension: s.output === 'JSON' ? 'json' : 'txt',
    fields,
    files: s.files,
    sample: s.sample,
  })
}
