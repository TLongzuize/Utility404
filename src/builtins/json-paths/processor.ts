import type { Processor } from '../../engine/types'
import { checkMemory } from '../../engine/memory'
export const process: Processor = (_, { options }) => {
  const pointers: string[] = []
  const stack: [unknown, string][] = [[JSON.parse(options.text), '']]
  let size = 0
  while (stack.length) {
    const [node, path] = stack.pop()!
    const entries = node && typeof node === 'object' ? Object.entries(node) : []
    if (!entries.length) pointers.push(path)
    for (const [key, child] of entries.reverse()) {
      const next = path + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1')
      size += next.length * 6 + 80
      checkMemory(size)
      stack.push([child, next])
    }
  }
  return { text: JSON.stringify(pointers, null, 2) }
}
