import { categories, foundationTools } from './manifests'
import { extraTools } from './extra-manifests'
import { vaultTools } from './file-manifests'
import { mediaTools } from './media-manifests'
import { pdfTools } from './pdf-manifests'
import { imageTools } from './image-manifests'
import type { Category } from '../engine/types'

export const tools = [...foundationTools, ...imageTools, ...pdfTools, ...mediaTools, ...vaultTools, ...extraTools]
export const toolsById = new Map(tools.map(tool => [tool.id, tool]))
export const activeCategories = (Object.keys(categories) as Category[]).filter(category => tools.some(tool => tool.category === category))

export const popularIds = ['merge-pdf', 'image-compress', 'json-formatter', 'word-counter', 'case-converter', 'base64', 'pdf-to-image', 'qr-generator']

export function findTools(query: string, category?: Category, localized: Readonly<Record<string, string>> = {}) {
  const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
  const words = normalize(query).trim().split(/\s+/).filter(Boolean)
  return tools.filter(tool => (!category || tool.category === category) && words.every(word =>
    normalize([tool.name, localized[tool.id] ?? '', tool.id, tool.description, categories[tool.category].name, ...tool.keywords].join(' ')).includes(word),
  ))
}
