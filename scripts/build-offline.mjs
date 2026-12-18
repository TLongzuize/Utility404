import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, normalize } from 'node:path/posix'

const base = new URL('../dist/', import.meta.url)
const root = (path) => new URL(path, base)
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const { offlineSchema } = JSON.parse(
  await readFile(new URL('../catalog/contracts.json', import.meta.url), 'utf8'),
)
// Keep the installed identity, scope and start URL stable. The release metadata
// participates in the cache fingerprint before the new worker is generated.
const manifest = JSON.parse(await readFile(root('app.webmanifest'), 'utf8'))
await writeFile(root('app.webmanifest'), JSON.stringify({ ...manifest, version }, null, 2) + '\n')
const assets = (await readdir(root('assets'), { recursive: true }))
  .filter((file) => /\.(?:m?js|css|woff2|png|svg|webp)$/.test(file))
  .map((file) => `assets/${file}`)
  .sort()
const resources = []
for (const path of await readdir(root('pdf-assets'), { recursive: true })) {
  if ((await stat(root(`pdf-assets/${path}`))).isFile()) resources.push(`pdf-assets/${path}`)
}
resources.sort()
const ocr = ['ocr/core.wasm', 'ocr/eng.bin', 'ocr/vie.bin']
const all = [...assets, ...resources, ...ocr, 'app.webmanifest', 'index.html']
const initial =
  /^(?:index|Center|Finish|extension\.worker|ToolPage|WorkflowPage|WorkspacePage|OfflineControls|FieldControl|WorkspaceTransfer|StructuredOutput|processor\.worker|foundation|rolldown-runtime|workspace-db|export|download|vi)-/
const helpers =
  /^(?:mark\.svg|sprites\.svg|studio-(?:day|night)\.png|app-\d+(?:-maskable)?\.png|(?:inter|space-grotesk)-(?:latin|latin-ext|vietnamese)-)/
const staticModules = new Map()
for (const name of assets.filter((name) => /\.m?js$/.test(name))) {
  const script = await readFile(root(name), 'utf8')
  const imports = [...script.matchAll(/(?:from\s*|import\s*)["']\.\/([^"']+)["']/g)]
  staticModules.set(
    name,
    imports
      .map((match) => normalize(join(dirname(name), match[1])))
      .filter((target) => assets.includes(target)),
  )
}
function withImports(names) {
  const result = new Set(names)
  for (const name of result) for (const child of staticModules.get(name) ?? []) result.add(child)
  return [...result].sort()
}
const core = withImports([
  'index.html',
  'app.webmanifest',
  ...assets.filter((name) => initial.test(basename(name)) || helpers.test(basename(name))),
])
const coreSet = new Set(core)
const pdf = withImports([
  ...assets.filter((name) => /^(?:pdf-|pdf\.worker|raster-)/.test(basename(name))),
  ...resources,
]).filter((name) => !coreSet.has(name))
const other = all.filter((name) => !coreSet.has(name))
// Prepare only the opened engine and its static dependencies. Heavy optional
// imports (PDF rendering, formatters, codecs) still load when actually used.
const engines = {}
for (const id of [
  'modules',
  'audio',
  'image',
  'video',
  'files',
  'pdf',
  'text-extras',
  'design',
  'developer',
  'calculators',
]) {
  const entries = [id]
  if (id === 'audio') entries.push('native-audio')
  if (['text-extras', 'design', 'developer', 'calculators'].includes(id)) entries.push('extras')
  const files = entries.map((entry) => {
    const path = assets.find((name) =>
      new RegExp('^' + entry + '-[a-zA-Z0-9_-]{8}[.]js$').test(basename(name)),
    )
    if (!path) throw new Error('Missing offline entry for ' + entry)
    return path
  })
  engines[id] = withImports(files).filter((name) => !coreSet.has(name))
}
async function pack(id, files) {
  let bytes = 0
  for (const file of files) bytes += (await stat(root(file))).size
  return { id, files, bytes, appVersion: version, schema: offlineSchema, identifier }
}
const serviceWorker = await readFile(new URL('service-worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256')
  .update(JSON.stringify({ version, offlineSchema }))
  .update(all.join('|'))
  .update(JSON.stringify(engines))
  .update(serviceWorker)
  .update(await readFile(root('index.html')))
// Public artwork and manifest paths are stable even when their bytes change.
for (const file of [
  ...resources,
  'app.webmanifest',
  ...assets.filter((name) => /\.(png|svg|webp)$/.test(name)),
])
  hash.update(await readFile(root(file)))
for (const file of ocr) hash.update(await readFile(root(file)))
const identifier = hash.digest('hex').slice(0, 16)
const languagePack = (lang) =>
  pack('ocr-' + lang, [
    ...withImports(
      assets.filter((n) => /^(modules|processor|recognize|raster|tesseract-core-lstm)-/.test(basename(n))),
    ).filter((n) => !coreSet.has(n)),
    ocr[0],
    'ocr/' + lang + '.bin',
  ])
const integrity = Object.fromEntries(
  await Promise.all(
    ocr.map(async (path) => [
      path,
      createHash('sha256')
        .update(await readFile(root(path)))
        .digest('hex'),
    ]),
  ),
)

const config = {
  version,
  offlineSchema,
  integrity,
  identifier,
  core,
  assets: all,
  engines,
  packs: [
    await pack('pdf', pdf),
    await languagePack('eng'),
    await languagePack('vie'),
    await pack('all', other),
  ],
}
await writeFile(root('sw.js'), `const UTILITY_BUILD = ${JSON.stringify(config)};\n${serviceWorker}`)
await writeFile(root('offline-packs.json'), JSON.stringify(config.packs, null, 2))

// Keep the authenticated delivery check outside the app, worker and offline packs.
if (
  process.env.VERCEL_ENV === 'preview' &&
  process.env.VERCEL_GIT_COMMIT_REF === 'preview/utility404-qa-01'
) {
  const { fileURLToPath } = await import('node:url')
  const { inventory } = await import('./release-integrity.mjs')
  const checks = ['check.html', 'check.css', 'check.js', 'host-policy.mjs']
  const files = (await inventory(fileURLToPath(new URL('../dist', import.meta.url)))).filter(
    ({ path }) => path !== 'check.json' && !checks.includes(path),
  )
  const manifest = JSON.stringify({ identifier, files })
  const digest = createHash('sha256').update(manifest).digest('hex')
  for (const file of checks) await writeFile(root(file), await readFile(new URL(file, import.meta.url)))
  await writeFile(root('check.json'), manifest)
  console.log('Preview verification inventory SHA-256', digest)
}
