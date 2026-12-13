import type { Pack, Processor } from './types'

const packs: Partial<Record<Pack, () => Promise<{ process: Processor }>>> = {
  modules: () => import('../builtins/modules'),
  foundation: () => import('../tools/foundation'),
  extras: () => import('../tools/extras'),
  audio: () => import('../tools/audio'),
  pdf: () => import('../tools/pdf'),
  image: () => import('../tools/image'),
  files: () => import('../tools/files'),
}

export async function loadProcessor(pack: Pack): Promise<Processor> {
  const load = packs[pack]
  if (!load) throw new Error('This processing engine is unavailable.')
  return (await load()).process
}
