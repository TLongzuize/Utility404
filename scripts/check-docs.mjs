// Verify live navigation from a source ZIP. Archived evidence may describe old trees.
import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, relative, resolve, isAbsolute } from 'node:path'
import assert from 'node:assert/strict'

const current = (await readdir('docs', { recursive: true }))
  .map((p) => 'docs/' + p.replaceAll('\\', '/'))
  .filter((p) => !p.startsWith('docs/archive/'))
const pages = [...(await readdir('.')), ...current].filter((p) => p.endsWith('.md')).sort()
let checked = 0
for (const page of pages) {
  const body = await readFile(page, 'utf8')
  for (const [, href] of body.matchAll(/(?:\]\(|(?:src|href)=")([^)"\s]+)/g)) {
    if (/^(?:https?:|mailto:|#)/.test(href)) continue
    const path = relative(resolve('.'), join(dirname(page), decodeURIComponent(href.split('#')[0])))
    assert(
      !isAbsolute(href) && !isAbsolute(path) && !path.startsWith('..'),
      page + ' unsupported path ' + href,
    )
    assert(await stat(path).catch(() => undefined), page + ' missing ' + path)
    checked++
  }
}
console.log(pages.length, 'current Markdown files;', checked, 'relative links resolved')
