import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, normalize } from 'node:path/posix'

const base = new URL('../dist/', import.meta.url)
const root = path => new URL(path, base)
const assets = (await readdir(root('assets'), { recursive: true }))
  .filter(file => /\.(?:m?js|css|woff2|png|svg|webp)$/.test(file))
  .map(file => `assets/${file}`).sort()
const resources = []
for (const path of await readdir(root('pdf-assets'), { recursive: true })) {
  if ((await stat(root(`pdf-assets/${path}`))).isFile()) resources.push(`pdf-assets/${path}`)
}
resources.sort()
const all = [...assets, ...resources, 'app.webmanifest', 'index.html']
const initial = /^(?:index|ToolPage|WorkflowPage|WorkspacePage|OfflineControls|FieldControl|WorkspaceTransfer|StructuredOutput|processor\.worker|foundation|rolldown-runtime|workspace-db|export|download|vi)-/
const helpers = /^(?:mark\.svg|sprites\.svg|studio-(?:day|night)\.png|app-\d+(?:-maskable)?\.png|(?:inter|space-grotesk)-(?:latin|latin-ext|vietnamese)-)/
const staticModules = new Map()
for (const name of assets.filter(name => /\.m?js$/.test(name))) {
  const script = await readFile(root(name), 'utf8')
  const imports = [...script.matchAll(/(?:from\s*|import\s*)["']\.\/([^"']+)["']/g)]
  staticModules.set(name, imports.map(match => normalize(join(dirname(name), match[1]))).filter(target => assets.includes(target)))
}
function withImports(names) {
  const result = new Set(names)
  for (const name of result) for (const child of staticModules.get(name) ?? []) result.add(child)
  return [...result].sort()
}
const core = withImports(['index.html', 'app.webmanifest', ...assets.filter(name => initial.test(basename(name)) || helpers.test(basename(name)))])
const coreSet = new Set(core)
const pdf = withImports([
  ...assets.filter(name => /^(?:pdf-|pdf\.worker|raster-)/.test(basename(name))),
  ...resources,
]).filter(name => !coreSet.has(name))
const other = all.filter(name => !coreSet.has(name))
async function pack(id, files) {
  let bytes = 0
  for (const file of files) bytes += (await stat(root(file))).size
  return { id, files, bytes }
}
const serviceWorker = await readFile(new URL('service-worker.js', import.meta.url), 'utf8')
const hash = createHash('sha256').update(all.join('|')).update(serviceWorker).update(await readFile(root('index.html')))
// Public artwork and manifest paths are stable even when their bytes change.
for (const file of [...resources, 'app.webmanifest', ...assets.filter(name => /\.(png|svg|webp)$/.test(name))]) hash.update(await readFile(root(file)))
const identifier = hash.digest('hex').slice(0, 16)
const config = { identifier, core, assets: all, packs: [await pack('pdf', pdf), await pack('all', other)] }
await writeFile(root('sw.js'), `const UTILITY_BUILD = ${JSON.stringify(config)};\n${serviceWorker}`)
await writeFile(root('offline-packs.json'), JSON.stringify(config.packs, null, 2))
