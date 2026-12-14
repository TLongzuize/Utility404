import { mkdtemp, mkdir, cp, writeFile, readFile, readdir, rm, copyFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileDigest } from './release-integrity.mjs'
import { inspect } from '../sdk/index.ts'
const target = resolve(process.argv[2] ?? 'release/developer')
const temp = await mkdtemp(join(tmpdir(), 'utility-sdk-'))
const run = (entry, args, cwd) => execFileSync(process.execPath, [entry, ...args], { cwd, stdio: 'inherit' })
try {
  const sdk = join(temp, 'package')
  await mkdir(join(sdk, 'scripts'), { recursive: true })
  const contracts = JSON.parse(await readFile('catalog/contracts.json', 'utf8'))
  const main = JSON.parse(await readFile('package.json', 'utf8'))
  const scripts = Object.fromEntries(
    Object.entries(main.scripts).filter(([key]) => key.startsWith('plugin:')),
  )
  await writeFile(
    join(sdk, 'package.json'),
    JSON.stringify(
      {
        name: 'utility404-plugin-sdk',
        version: contracts.sdk,
        private: true,
        type: 'module',
        license: 'MIT',
        engines: main.engines,
        scripts,
      },
      null,
      2,
    ) + '\n',
  )
  for (const file of [
    'sdk',
    'LICENSE',
    'scripts/plugin.mjs',
    'docs/development/PLUGIN_DEVELOPMENT.md',
    'docs/development/PLUGIN_API.md',
    'docs/security/EXTENSION_SECURITY.md',
    'docs/development/PACKAGE_FORMAT.md',
  ])
    await cp(file, join(sdk, file), { recursive: true })
  await copyFile('docs/development/PLUGIN_DEVELOPMENT.md', join(sdk, 'README.md'))
  await mkdir(target, { recursive: true })
  const name = 'utility404-plugin-sdk-v' + contracts.sdk + '.zip'
  const file = join(temp, name)
  execFileSync('zip', ['-Xqr', file, '.'], { cwd: sdk })
  execFileSync('unzip', ['-tq', file])
  const unpacked = join(temp, 'extracted')
  execFileSync('unzip', ['-q', file, '-d', unpacked])
  run('scripts/plugin.mjs', ['test'], unpacked)
  run('scripts/plugin.mjs', ['pack', '--out', target], unpacked)
  const samples = JSON.parse(await readFile('sdk/examples/cases.json', 'utf8'))
  const files = (await readdir(target)).filter((n) => n.endsWith('.u404plugin')).sort()
  const ids = await Promise.all(
    files.map(async (path) => (await inspect(await readFile(join(target, path), 'utf8'))).definition.id),
  )
  if (JSON.stringify(ids.sort()) !== JSON.stringify(samples.map((s) => s.id).sort()))
    throw Error('Package set mismatch')
  await copyFile(file, join(target, name))
  const sums = []
  for (const path of [name, ...files]) sums.push((await fileDigest(join(target, path))).sha256 + '  ' + path)
  await writeFile(join(target, 'SHA256SUMS'), sums.join('\n') + '\n')
  console.log('SDK and', files.length, 'extension packages verified')
} finally {
  await rm(temp, { recursive: true, force: true })
}
