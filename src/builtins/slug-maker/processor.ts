import type { Processor } from '../../engine/types'
export const process: Processor = (_, { options }) => {
  const text = options.text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (!text) throw Error('Enter Latin letters or digits.')
  return { text }
}
