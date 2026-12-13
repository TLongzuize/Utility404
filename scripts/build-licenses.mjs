import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'

const root = new URL('../', import.meta.url)
const output = new URL('dist/licenses/', root)
const lock = JSON.parse(await readFile(new URL('package-lock.json', root), 'utf8'))
await mkdir(output, { recursive: true })
for (const filename of ['LICENSE', 'THIRD_PARTY_NOTICES.md'])
  await cp(new URL(filename, root), new URL(filename, output))

await cp(new URL('vendor/ocr-notices/', root), new URL('ocr/', output), { recursive: true })
const overrides = {
  '@pdf-lib/fontkit@1.1.1': 'fontkit-1.1.1-NOTICE.txt',
  'saxes@6.0.0': 'saxes-6.0.0-ISC.txt',
  'railroad-diagrams@1.0.0': 'railroad-diagrams-CC0-1.0.txt',
}
const packages = []
for (const [path, dependency] of Object.entries(lock.packages)) {
  if (!path || dependency.dev) continue
  const directory = new URL(`${path}/`, root)
  let entry
  try {
    entry = JSON.parse(await readFile(new URL('package.json', directory), 'utf8'))
  } catch (error) {
    if (dependency.optional && error.code === 'ENOENT') continue
    throw error
  }
  // PDF.js's optional native Node canvas binaries are absent from the browser build.
  if (dependency.optional && entry.name.startsWith('@napi-rs/canvas-')) continue
  const key = path.replaceAll('node_modules/', '').replace(/[^a-z0-9.-]/gi, '-') + '-' + entry.version
  const candidates = (await readdir(directory, { withFileTypes: true })).filter(
    (file) => file.isFile() && /^(license|licence|notice|copying|ofl|copyright)(?:[._-]|$)/i.test(file.name),
  )
  const fallback = overrides[`${entry.name}@${entry.version}`]
  if (!entry.license || (!candidates.length && !fallback))
    throw new Error(`Missing runtime package license notice for ${entry.name}@${entry.version}`)
  const notices = []
  if (!candidates.length && fallback) {
    await cp(new URL(`vendor/licenses/${fallback}`, root), new URL(fallback, output))
    notices.push(fallback)
  }
  for (const candidate of candidates) {
    const name = `${key}-${basename(candidate.name)}`
    await cp(new URL(candidate.name, directory), new URL(name, output))
    notices.push(name)
  }
  packages.push({ name: entry.name, version: entry.version, license: entry.license, notices })
}
await writeFile(new URL('runtime.json', output), JSON.stringify(packages, null, 2) + '\n')
console.log(`Copied license notices for ${packages.length} installed runtime packages.`)
