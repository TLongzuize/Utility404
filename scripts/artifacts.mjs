import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'

const root = new URL('../', import.meta.url)
const path = name => new URL(name, root)
const { version } = JSON.parse(await readFile(path('package.json'), 'utf8'))
const tag = `v${version}`
const build = await readFile(path('dist/index.html'))
const release = path('release/')
await mkdir(release, { recursive: true })
const temp = await mkdtemp(join(tmpdir(), 'utility404-release-'))
const outputs = []

function filename(kind) {
  return `utility404-${kind}-${tag}.zip`
}
async function zip(kind, directory) {
  const name = filename(kind)
  const staging = join(temp, name)
  execFileSync('zip', ['-q', '-r', staging, '.'], { cwd: directory })
  await cp(staging, new URL(name, release))
  outputs.push(name)
}

try {
  const web = join(temp, 'web')
  await mkdir(web)
  await cp(path('dist/'), web, { recursive: true })
  await zip('web-pwa', web)
  const host = join(temp, 'self-hosted')
  await mkdir(host)
  await cp(web, join(host, 'site'), { recursive: true })
  await cp(path('SELF_HOSTING.md'), join(host, 'README.md'))
  await cp(path('LICENSE'), join(host, 'LICENSE'))
  await zip('self-hosted', host)

  const source = filename('source')
  execFileSync('git', ['archive', '--format=zip', `--prefix=utility404-${tag}/`, '-o', fileURLToPath(new URL(source, release)), tag], { cwd: root })
  outputs.push(source)

  const packs = JSON.parse(await readFile(path('dist/offline-packs.json'), 'utf8'))
  const buildHash = createHash('sha256').update(build).digest('hex')
  for (const pack of packs) {
    const directory = join(temp, `pack-${pack.id}`)
    await mkdir(directory)
    const files = []
    for (const file of pack.files) {
      const destination = join(directory, 'site', file)
      await mkdir(dirname(destination), { recursive: true })
      await cp(path(`dist/${file}`), destination)
      files.push({ path: file, sha256: createHash('sha256').update(await readFile(destination)).digest('hex') })
    }
    await cp(path('dist/licenses/'), join(directory, 'site', 'licenses'), { recursive: true })
    await writeFile(join(directory, 'PACK.json'), JSON.stringify({ version, build: buildHash, pack: pack.id, files }, null, 2) + '\n')
    await writeFile(join(directory, 'README.txt'), `Utility404 ${tag} offline resources\n\nCopy site/ into the static assets of the matching Utility404 build.\nPACK.json identifies the expected index.html and asset checksums. Install the\npack from the app’s Privacy Center to cache it in your browser.\n`)
    await zip(`offline-${pack.id}`, directory)
  }
  const hashes = []
  for (const name of outputs) {
    const blob = await readFile(new URL(name, release))
    hashes.push(`${createHash('sha256').update(blob).digest('hex')}  ${name}`)
    execFileSync('unzip', ['-tq', fileURLToPath(new URL(name, release))], { stdio: 'ignore' })
    console.log(`${name} (${blob.length.toLocaleString('en-US')} bytes)`)
  }
  await writeFile(new URL('SHA256SUMS', release), hashes.join('\n') + '\n')
} finally { await rm(temp, { force: true, recursive: true }) }
