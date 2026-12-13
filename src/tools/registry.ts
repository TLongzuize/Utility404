import { categories, foundationTools } from './manifests'
import { extraTools } from './extra-manifests'
import { vaultTools } from './file-manifests'
import { mediaTools } from './media-manifests'
import { pdfTools } from './pdf-manifests'
import { imageTools } from './image-manifests'
import type { Category } from '../engine/types'

export const tools = [
  ...foundationTools,
  ...imageTools,
  ...pdfTools,
  ...mediaTools,
  ...vaultTools,
  ...extraTools,
]
export const toolsById = new Map(tools.map((tool) => [tool.id, tool]))
export const activeCategories = (Object.keys(categories) as Category[]).filter((category) =>
  tools.some((tool) => tool.category === category),
)

export const popularIds = [
  'merge-pdf',
  'image-compress',
  'json-formatter',
  'word-counter',
  'zip-create',
  'qr-generator',
  'password-generator',
  'video-frame',
]

export const normalizeSearch = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export function findTools(
  query: string,
  category?: Category,
  localized: Readonly<Record<string, string>> = {},
) {
  const candidates = tools.filter((tool) => !category || tool.category === category)
  const phrase = normalizeSearch(query)
  if (!phrase) return candidates
  const words = phrase.split(' ')
  const matches = candidates.flatMap((tool) => {
    const title = [tool.name, localized[tool.id] ?? '', tool.id].map(normalizeSearch)
    const identity = title.join(' ').split(' ')
    const keywords = normalizeSearch(tool.keywords.join(' ')).split(' ')
    const formats = normalizeSearch([...tool.inputFormats, ...tool.outputFormats].join(' ')).split(' ')
    const group = normalizeSearch(`${tool.category} ${categories[tool.category].name} ${tool.status}`).split(
      ' ',
    )
    const description = normalizeSearch(tool.description).split(' ')
    const prefix = (terms: string[], word: string) => terms.some((term) => term.startsWith(word))
    const weights = words.map((word) => {
      if (identity.includes(word)) return 22
      if (prefix(identity, word)) return 18
      if (keywords.includes(word)) return 15
      if (prefix(keywords, word)) return 12
      if (formats.includes(word)) return 10
      if (group.includes(word)) return 6
      if (prefix(description, word)) return 3
      return [...identity, ...keywords, ...formats, ...group, ...description].some((term) =>
        term.includes(word),
      )
        ? 1
        : 0
    })
    if (weights.includes(0)) return []
    const bonus = title.includes(phrase)
      ? 120
      : title.some((label) => label.startsWith(phrase))
        ? 60
        : title.some((label) => label.includes(phrase))
          ? 30
          : 0
    return [{ tool, score: weights.reduce((sum, weight) => sum + weight, bonus) }]
  })
  return matches.sort((a, b) => b.score - a.score).map((match) => match.tool)
}
