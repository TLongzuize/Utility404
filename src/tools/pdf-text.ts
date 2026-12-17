type Run = { str: string; transform: number[]; dir: string; width: number; height: number; hasEOL: boolean }

// Writer can paint a fallback font in a second pass on the same baseline.
// PDF.js emits spaces for the holes in the first pass, including holes inside
// a longer run. Only fill those slots if the entire overprint can be matched.
// Leave ordinary lines, columns, rotated and RTL text in PDF stream order.
function repairLine(line: Run[]) {
  if (
    line.length < 2 ||
    line.length > 256 ||
    line.some(
      (r) =>
        r.dir !== 'ltr' || r.transform[1] || r.transform[2] || r.transform[0] <= 0 || r.str.length > 2048,
    )
  )
    return
  if (!line.some((r, i) => i > 0 && r.transform[4] < line[i - 1].transform[4] + line[i - 1].width - 0.5))
    return
  const base: { item: Run; chars: string[]; separator: string }[] = []
  let right = -Infinity
  let repaired = false
  for (const glyph of line) {
    const start = glyph.transform[4]
    const gap = Math.max(0.5, glyph.height * 0.15)
    if (start >= right - 0.5) {
      // Writer can resume ordinary text after each font or link change.
      const separator = base.length && start - right > gap && glyph.str.trim() ? ' ' : ''
      base.push({ item: glyph, chars: Array.from(glyph.str), separator })
      right = start + glyph.width
      continue
    }
    // Ignore positioning gaps between overprinted glyphs. Only a short
    // sequence of accented letters can fill an unambiguous existing hole.
    if (!glyph.str.trim()) continue
    if (!/^(?:[Đđ]|[a-z]\p{Mark}+){1,8}$/iu.test(glyph.str.normalize('NFD'))) return
    const center = start + glyph.width / 2
    const slot = base.find(
      ({ item }) => center >= item.transform[4] && center < item.transform[4] + item.width,
    )
    if (!slot) return
    const { item, chars } = slot
    const offset = start - item.transform[4]
    if (offset < -0.5 || offset + glyph.width > item.width + 0.5) return
    if (item.str === ' ' && chars[0] === ' ') {
      // A single PDF.js space can cover both the missing letters and
      // the word boundary. Preserve the unpainted side of that gap.
      const leading = offset > gap ? ' ' : ''
      const trailing = item.width - offset - glyph.width > gap ? ' ' : ''
      chars[0] = leading + glyph.str + trailing
    } else {
      const position = ((center - item.transform[4]) / item.width) * chars.length - 0.5
      const candidates = chars
        .map((c, i) => (c === ' ' ? i : -1))
        .filter((i) => i >= 0 && Math.abs(i - position) < 1)
      if (candidates.length !== 1) return
      chars[candidates[0]] = glyph.str
    }
    repaired = true
  }
  if (repaired)
    return base
      .map(({ chars, separator }) => separator + chars.join(''))
      .join('')
      .trim()
}

export function pageText(items: readonly (Run | { type: string })[]) {
  let line: Run[] = []
  const lines: string[] = []
  function flush() {
    if (!line.length) return
    lines.push(
      repairLine(line) ??
        line
          .filter((r) => r.str.trim())
          .map((r) => r.str)
          .join(' ')
          .trim(),
    )
    line = []
  }
  for (const run of items) {
    if (!('str' in run)) continue
    if (line.length && Math.abs(line[0].transform[5] - run.transform[5]) > 0.5) flush()
    if (run.str) line.push(run)
    if (run.hasEOL) flush()
  }
  flush()
  return lines.join('\n').trim()
}
