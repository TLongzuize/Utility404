import { userError } from './messages'

function pageRanges(input: string, count: number) {
  return input.split(',').map((piece) => {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(piece.trim())
    if (!match) throw new Error('Use page numbers and ranges such as 1, 3-5.')
    const first = Number(match[1])
    const last = Number(match[2] ?? match[1])
    if (
      !Number.isSafeInteger(first) ||
      !Number.isSafeInteger(last) ||
      first < 1 ||
      first > last ||
      last > count
    ) {
      throw userError('Choose pages within 1–{count}, with ranges in ascending order.', { count })
    }
    return { first, last }
  })
}

// A workflow can count an explicit selection without opening or enumerating pages.
export function selectedPageCount(input: string) {
  if (!input.trim()) return undefined
  const ranges = pageRanges(input, Number.MAX_SAFE_INTEGER).sort((a, b) => a.first - b.first)
  if (ranges.some(({ first }, index) => index > 0 && ranges[index - 1].last >= first)) return undefined
  return ranges.reduce((sum, { first, last }) => sum + (last - first + 1), 0)
}

export function pdfPages(input: string, count: number, required = false) {
  if (!input.trim()) {
    if (required) throw new Error('Enter at least one page number.')
    return Array.from({ length: count }, (_, index) => index)
  }
  const indices = new Set<number>()
  for (const { first, last } of pageRanges(input, count)) {
    for (let index = first - 1; index < last; index++) {
      if (indices.has(index)) throw userError('Page {page} appears more than once.', { page: index + 1 })
      indices.add(index)
    }
  }
  return [...indices]
}

export async function pdfBytes(file: File) {
  const header = new TextDecoder().decode(await file.slice(0, 1024).arrayBuffer())
  if (!/%PDF-\d\.\d/.test(header)) throw new Error('Choose a PDF with a valid file signature.')
  return new Uint8Array(await file.arrayBuffer())
}
