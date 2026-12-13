import { readFile } from 'node:fs/promises'
import { expect, test } from 'vitest'
import { names, strings } from '../../src/app/vi'
import { activeCategories, tools } from '../../src/tools/registry'

test('the 121-tool release matches the documented catalog and Vietnamese name coverage', () => {
  const counts: Record<string, number> = {}
  for (const tool of tools) {
    expect(tool.status).toBe('stable')
    expect(tool.limitations.length).toBeGreaterThan(0)
    counts[tool.category] = (counts[tool.category] ?? 0) + 1
  }
  expect(counts).toEqual({
    pdf: 15,
    image: 15,
    audio: 12,
    video: 3,
    files: 13,
    developer: 22,
    text: 12,
    security: 9,
    design: 10,
    calculators: 10,
  })
  expect(Object.keys(names).sort()).toEqual(tools.map((tool) => tool.id).sort())
})

test('the Studio catalog covers descriptions and field names in Vietnamese', () => {
  expect(tools).toHaveLength(121)
  for (const tool of tools) {
    expect(strings[tool.description], tool.id).toBeTruthy()
    for (const field of tool.fields) {
      if (field.label === 'JWT') continue // The acronym is the field name in both languages.
      expect(strings[field.label], tool.id + ' / ' + field.label).toBeTruthy()
    }
  }
})

test('every tool, family and sidebar destination has its own local pixel symbol', async () => {
  const sprite = await readFile(new URL('../../public/assets/sprites.svg', import.meta.url), 'utf8')
  const symbols = [...sprite.matchAll(/<symbol id="([^"]+)" viewBox="0 0 24 24">([\s\S]*?)<\/symbol>/g)]
  const navigation = ['home', 'grid', 'star', 'clock', 'workspace', 'workflow', 'shield', 'settings']
  const expected = [
    ...tools.map((t) => 'tool-' + t.id),
    ...activeCategories,
    ...navigation.map((n) => 'nav-' + n),
  ]
  expect(symbols.map((s) => s[1]).sort()).toEqual(expected.sort())
  expect(new Set(symbols.map((s) => s[2].replace(/\s/g, ''))).size).toBe(expected.length)
  expect(sprite).not.toMatch(/<script|<image|<use|<foreignObject|href=/i)
})
