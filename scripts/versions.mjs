// Replay explicit decisions from the last published catalog. A build never writes its own baseline.
import { registry } from './catalog.mjs'
import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { apiVersion, validate, newer } from '../sdk/index.ts'
const { values } = parseArgs({
  options: {
    review: { type: 'boolean' },
    change: { type: 'string', multiple: true },
    reason: { type: 'string' },
    unchanged: { type: 'boolean' },
  },
})
const json = async (path) => JSON.parse(await readFile(path, 'utf8'))
const serialize = (data) => JSON.stringify(data, null, 2) + '\n'
const baseline = await json('catalog/r11.json')
const history = await json('catalog/reviews.json')
const contracts = await json('catalog/contracts.json')
const { tools } = await registry()
const current = Object.fromEntries(tools.map((t) => [t.id, t.version]))
assert.equal(Object.keys(baseline).length, 121)
assert.deepEqual(Object.keys(await json('catalog/legacy-versions.json')).sort(), Object.keys(baseline).sort())
const lock = 'catalog/versions.lock.json'
const inventory = 'docs/releases/TOOL_VERSIONS.md'
const original = await json(lock).catch((e) => {
  if (e.code !== 'ENOENT') throw e
})
const sourceFiles = (await readdir('src', { recursive: true }))
  .filter((p) => /\.(?:ts|tsx|json)$/.test(p))
  .map((p) => 'src/' + p.replaceAll('\\', '/'))
sourceFiles.push('sdk/index.ts', 'catalog/contracts.json', 'package-lock.json', 'scripts/service-worker.js')
const examples = (await readdir('sdk/examples'))
  .filter((f) => f.startsWith('forge404.') && f.endsWith('.json'))
  .sort()
sourceFiles.push(...examples.map((path) => 'sdk/examples/' + path))
const digests = {}
for (const path of sourceFiles.sort()) {
  const source = (await readFile(path, 'utf8')).replaceAll('\r\n', '\n')
  const content = path.startsWith('sdk/examples/') ? JSON.stringify(JSON.parse(source)) : source
  digests[path] = createHash('sha256').update(content).digest('hex')
  if (path.endsWith('/processor.ts')) assert(!source.includes('Unfinished draft'), path + ' is unfinished')
}
const paths = [...new Set([...Object.keys(digests), ...Object.keys(original?.sources ?? {})])].filter(
  (p) => digests[p] !== original?.sources[p],
)
const reviewing = !!values.review
if (reviewing) {
  assert(
    values.reason?.trim().length >= 12,
    'Explain the behavioral impact and justify versions retained with --reason',
  )
  assert(
    !!values.unchanged !== !!values.change?.length,
    'Supply --unchanged or one --change id:level per tool',
  )
  const decisions = (values.change ?? []).map((spec) => {
    const parts = spec.split(':')
    assert.equal(parts.length, 2)
    return { ids: [parts[0]], change: parts[1], reason: values.reason, files: paths }
  })
  if (original)
    assert(paths.length || JSON.stringify(current) !== JSON.stringify(original.versions), 'Nothing changed')
  history.push({ reason: values.reason, reviewedFiles: paths, decisions })
} else if (!original || paths.length) {
  throw Error(
    'Review shared tool behavior before building. Run npm run versions:review with a justification. Changed: ' +
      paths.join(', '),
  )
}
const entries = new Map(
  Object.keys(baseline).map((id) => [
    id,
    {
      version: '1.0.0',
      change: 'unchanged',
      reason: 'Same tool inputs, output and processing behavior. Shared UI and formatting only.',
      files: [],
    },
  ]),
)
for (const review of history) {
  assert(review.reason.trim().length >= 12)
  const seen = new Set()
  for (const decision of review.decisions) {
    const { ids, change, reason, files } = decision
    assert(reason?.trim().length >= 12 && ids.length && Array.isArray(files))
    for (const id of ids) {
      assert(Object.hasOwn(current, id) && !seen.has(id), 'Unknown or repeated ID ' + id)
      seen.add(id)
      const old = entries.get(id)
      let version = '1.0.0'
      if (old) {
        const idx = ['major', 'minor', 'patch'].indexOf(change)
        assert(idx >= 0, 'Invalid semantic change for ' + id)
        const numbers = old.version.split('.').map(Number)
        numbers[idx]++
        numbers.fill(0, idx + 1)
        version = numbers.join('.')
      } else assert.equal(change, 'new', id + ' must start as new at 1.0.0')
      entries.set(id, { version, change, reason, files })
    }
  }
}
assert.equal(entries.size, tools.length, 'Declare all new tools and retain the baseline')
const official = {}
for (const path of examples) {
  const def = await json('sdk/examples/' + path)
  validate(def)
  assert(!Object.hasOwn(official, def.id) && !Object.hasOwn(current, def.id))
  assert.equal(path, def.id + '.json')
  const prev = original?.official[def.id]
  const file = 'sdk/examples/' + path
  if (prev && original.sources[file] && digests[file] !== original.sources[file]) {
    assert(newer(def.version, prev), 'Changed extension must be newer than ' + prev + ' for ' + def.id)
  }
  assert.equal(contracts.packageSchema, def.schema)
  official[def.id] = def.version
}
for (const id of Object.keys(original?.official ?? {}))
  assert(Object.hasOwn(official, id), 'Missing official extension ' + id)
assert.equal(contracts.extensionApi, apiVersion)
assert.equal(contracts.ocrCore, (await json('package.json')).dependencies['tesseract.js-core'])
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
assert(semver.test(contracts.sdk) && Object.values(contracts.engines).every((n) => semver.test(n)))
const rows = []
for (const t of tools) {
  const { version, reason, change, files } = entries.get(t.id)
  assert.equal(
    t.version,
    version,
    'Unreviewed version for ' + t.id + ' — review the manifest and catalog/reviews.json',
  )
  assert(contracts.engines[t.engine])
  const was = Object.hasOwn(baseline, t.id) ? '1.0.0' : '—'
  if (was !== '—') assert.equal(t.category, baseline[t.id])
  const refs = files.length ? files.join(', ') : 'src/tools/ · ' + t.engine
  rows.push(
    [t.id, t.name, was, was, version, change, reason, refs]
      .map((s) => s.replaceAll('|', '\\|').replaceAll('\n', ' '))
      .join(' | '),
  )
}
const doc = [
  '# Built-in version inventory',
  '',
  'The original R11 and R12 manifests both reported 1.0.0 for the same 121 tools. This table accounts for R12 behavior exactly once. The unpublished synchronized 1.1.0 display was never a per-tool release. See catalog/reviews.json for ordered decisions. Generated by scripts/versions.mjs.',
  '',
  'ID | Tool | R11 | R12 | EVOLUTION | Classification | Reason | Implementation',
  '--- | --- | --- | --- | --- | --- | --- | ---',
  ...rows,
  '',
].join('\n')
const next = {
  versions: current,
  official,
  contracts,
  reviewDigest: createHash('sha256').update(serialize(history)).digest('hex'),
  sources: digests,
}
if (reviewing) {
  await mkdir('docs/releases', { recursive: true })
  await writeFile('catalog/reviews.json', serialize(history))
  await writeFile(lock, serialize(next))
  await writeFile(inventory, doc)
} else {
  assert.deepEqual(original, next, 'Reviewed version baseline differs')
  assert.equal((await readFile(inventory, 'utf8')).replaceAll('\r\n', '\n'), doc, 'Stale inventory')
}
console.log(
  tools.length,
  'independently versioned tools;',
  Object.keys(official).length,
  'extensions;',
  history.length,
  'reviews',
)
