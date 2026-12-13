import type { Processor } from '../../engine/types'
export const process: Processor = (_, { options }) => {
  const counts = new Map<string, number>()
  for (const [word] of options.text
    .normalize('NFC')
    .toLowerCase()
    .matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu)) {
    counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  if (!counts.size) throw Error('Enter at least one word.')
  return {
    text: [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([word, n]) => word + '\t' + n)
      .join('\n'),
  }
}
