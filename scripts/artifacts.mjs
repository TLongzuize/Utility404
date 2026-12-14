import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileDigest, inventory, matchesReleaseTag, safeMember, writeJson } from './release-integrity.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const path = (name) => join(root, name)
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const { version } = JSON.parse(await readFile(path('package.json'), 'utf8'))
const versionName = `v${version}`
const tag = process.argv[2] ?? versionName
if (!matchesReleaseTag(version, tag))
  throw new Error(`Choose ${versionName} or a numbered rebuild tag such as ${versionName}-r2.`)
const commit = git('rev-parse', 'HEAD')
if (
  git('rev-parse', `refs/tags/${tag}^{commit}`) !== commit ||
  git('status', '--porcelain', '--untracked-files=no')
) {
  throw new Error(`Check out the clean ${tag} release commit before packaging.`)
}

const release = path(`release/${tag}`)
const temp = await mkdtemp(join(tmpdir(), 'utility404-release-'))
const outputs = []
const filename = (kind) => `utility404-${kind}-${versionName}.zip`

function zip(kind, directory) {
  const name = filename(kind)
  execFileSync('zip', ['-q', '-r', join(temp, name), '.'], { cwd: directory })
  outputs.push({ kind, name })
}

try {
  const source = filename('source')
  const extraction = join(temp, 'source-checkout')
  const checkout = join(extraction, `utility404-${versionName}`)
  await mkdir(extraction)
  execFileSync(
    'git',
    ['archive', '--format=zip', `--prefix=utility404-${versionName}/`, '-o', join(temp, source), commit],
    { cwd: root },
  )
  execFileSync('unzip', ['-q', join(temp, source), '-d', extraction])
  execFileSync('npm', ['ci'], { cwd: checkout, stdio: 'inherit' })
  execFileSync('npm', ['run', 'build'], { cwd: checkout, stdio: 'inherit' })
  const dist = join(checkout, 'dist')
  const productionFiles = await inventory(dist)
  const { versions, contracts, official } = JSON.parse(
    await readFile(join(checkout, 'catalog/versions.lock.json'), 'utf8'),
  )
  const build = {
    toolVersions: versions,
    contracts,
    extensions: official,
    version,
    tag,
    commit,
    tree: git('rev-parse', 'HEAD^{tree}'),
    node: process.version,
    npm: execFileSync('npm', ['--version'], { encoding: 'utf8' }).trim(),
    packageLock: await fileDigest(join(checkout, 'package-lock.json')),
    entrypoint: productionFiles.find((file) => file.path === 'index.html'),
    files: productionFiles,
  }
  const web = join(temp, 'web')
  await cp(dist, web, { recursive: true })
  await writeFile(join(web, 'RELEASE.json'), writeJson(build))
  zip('web-pwa', web)

  const host = join(temp, 'self-hosted')
  await mkdir(host)
  await cp(web, join(host, 'site'), { recursive: true })
  await cp(path('SELF_HOSTING.md'), join(host, 'README.md'))
  await cp(path('LICENSE'), join(host, 'LICENSE'))
  await cp(path('scripts/serve-static.mjs'), join(host, 'serve.mjs'))
  zip('self-hosted', host)

  outputs.push({ kind: 'source', name: source })

  const packs = JSON.parse(await readFile(join(dist, 'offline-packs.json'), 'utf8'))
  for (const pack of packs) {
    if (!['pdf', 'ocr-eng', 'ocr-vie', 'all'].includes(pack.id) || !pack.files.every(safeMember))
      throw new Error('Invalid offline pack manifest.')
    const directory = join(temp, `pack-${pack.id}`)
    const files = []
    for (const file of pack.files) {
      const destination = join(directory, 'site', file)
      await mkdir(dirname(destination), { recursive: true })
      await cp(join(dist, file), destination)
      files.push({ path: file, ...(await fileDigest(destination)) })
    }
    await cp(join(dist, 'licenses'), join(directory, 'site', 'licenses'), { recursive: true })
    await writeFile(
      join(directory, 'PACK.json'),
      writeJson({ version, tag, commit, build: build.entrypoint.sha256, pack: pack.id, files }),
    )
    await writeFile(
      join(directory, 'README.txt'),
      `Utility404 ${versionName} offline resources\n\nCopy site/ into the static assets of the matching Utility404 build.\nPACK.json identifies the build and resource hashes. Choose the corresponding\npack in Utility404's advanced settings to cache it in your browser.\n`,
    )
    zip(`offline-${pack.id}`, directory)
  }

  const packages = await Promise.all(
    outputs.map(async (output) => ({ ...output, ...(await fileDigest(join(temp, output.name))) })),
  )
  await writeFile(join(temp, 'RELEASE.json'), writeJson({ ...build, packages }))
  await writeFile(join(temp, 'SHA256SUMS'), packages.map((file) => `${file.sha256}  ${file.name}\n`).join(''))
  execFileSync(process.execPath, [path('scripts/verify-artifacts.mjs'), temp], {
    cwd: root,
    stdio: 'inherit',
  })

  await mkdir(release, { recursive: true })
  for (const name of [
    ...packages.map((file) => file.name),
    'RELEASE.json',
    'SHA256SUMS',
    'VERIFICATION.json',
  ]) {
    await cp(join(temp, name), join(release, name))
  }
  for (const file of packages)
    console.log(`${file.name} (${file.bytes.toLocaleString('en-US')} bytes) ${file.sha256}`)
  console.log(release)
} finally {
  await rm(temp, { force: true, recursive: true })
}
