import { createServer } from 'vite'
import { writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
export async function registry() {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, hmr: false },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { tools } = await vite.ssrLoadModule('/src/tools/registry.ts')
    const { names } = await vite.ssrLoadModule('/src/app/vi-names.ts')
    return { tools, names }
  } finally {
    await vite.close()
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { tools, names } = await registry()
  const snapshot = Object.fromEntries(tools.map((t) => [t.id, t.category]))
  assert.equal(Object.keys(snapshot).length, tools.length)
  if (process.argv.includes('--write')) {
    await writeFile('catalog/stable.json', JSON.stringify(snapshot, null, 2) + '\n')
  } else {
    const expected = JSON.parse(await readFile('catalog/stable.json', 'utf8'))
    assert.deepEqual(
      snapshot,
      expected,
      'Review tool/category changes and regenerate the baseline explicitly.',
    )
  }
  const categories = [
    'pdf',
    'image',
    'audio',
    'video',
    'files',
    'developer',
    'text',
    'security',
    'design',
    'calculators',
  ]
  for (const path of ['README.md', 'README.vi.md']) {
    const before = await readFile(path, 'utf8')
    let count = 0
    const after = before
      .replace(/<p align="center">\d+ (tools|công cụ)/, '<p align="center">' + tools.length + ' $1')
      .replace(/(<summary><strong>.*?<\/strong> · )\d+<\/summary>[\s\S]*?<\/details>/g, (_, head) => {
        const category = categories[count++]
        const found = tools.filter((t) => t.category === category)
        assert(found.length)
        const list = found.map((t) => '- ' + (path === 'README.md' ? t.name : names[t.id])).join('\n')
        return head + found.length + '</summary>\n\n' + list + '\n\n</details>'
      })
    assert.equal(count, categories.length)
    if (process.argv.includes('--write')) await writeFile(path, after)
    else
      assert(after === before, path + ' catalog drift. Review changes before running npm run catalog:update')
  }
  if (process.argv.includes('--list'))
    for (const tool of tools) console.log(tool.category, tool.id, tool.name, names[tool.id])
  console.log(tools.length, 'built-in tools')
}
