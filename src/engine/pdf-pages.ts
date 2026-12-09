export function pdfPages(input: string, count: number, required = false) {
  if (!input.trim()) {
    if (required) throw new Error('Enter at least one page number.')
    return Array.from({ length: count }, (_, index) => index)
  }
  const indices = new Set<number>()
  for (const piece of input.split(',')) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(piece.trim())
    if (!match) throw new Error('Use page numbers and ranges such as 1, 3-5.')
    const first = Number(match[1])
    const last = Number(match[2] ?? match[1])
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first < 1 || first > last || last > count) {
      throw new Error(`Choose pages within 1–${count}, with ranges in ascending order.`)
    }
    for (let index = first - 1; index < last; index++) {
      if (indices.has(index)) throw new Error(`Page ${index + 1} appears more than once.`)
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
