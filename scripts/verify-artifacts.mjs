import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { fileDigest, inventory, matchesReleaseTag, safeMember, writeJson } from './release-integrity.mjs'
import { startStatic } from './serve-static.mjs'

const input = process.argv[2]
if (!input) throw new Error('Pass the release directory containing RELEASE.json.')
const directory = resolve(input)
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const release = await readJson(join(directory, 'RELEASE.json'))
assert.match(release.commit, /^[a-f\d]{40,64}$/)
assert(matchesReleaseTag(release.version, release.tag))
const versionName = `v${release.version}`
assert.deepEqual(release.packages.map((file) => file.kind).sort(), [
  'offline-all',
  'offline-ocr-eng',
  'offline-ocr-vie',
  'offline-pdf',
  'self-hosted',
  'source',
  'web-pwa',
])
const temp = await mkdtemp(join(tmpdir(), 'utility404-verify-'))
const checks = []

async function checkSite(site) {
  const manifest = await readJson(join(site, 'RELEASE.json'))
  assert.equal(manifest.version, release.version)
  assert.equal(manifest.tag, release.tag)
  assert.equal(manifest.commit, release.commit)
  assert.deepEqual(manifest.files, release.files)
  for (const key of ['toolVersions', 'contracts', 'extensions']) assert.deepEqual(manifest[key], release[key])
  assert.deepEqual(
    (await inventory(site)).filter((file) => file.path !== 'RELEASE.json'),
    release.files,
  )
  const pwa = await readJson(join(site, 'app.webmanifest'))
  assert.equal(pwa.version, release.version)
  assert.equal(pwa.id, './')
  assert.equal(pwa.scope, './')
  const worker = (await readFile(join(site, 'sw.js'), 'utf8')).split('\n', 1)[0]
  const config = JSON.parse(worker.replace(/^const UTILITY_BUILD = /, '').replace(/;$/, ''))
  assert.equal(config.version, release.version)
  assert.equal(config.offlineSchema, release.contracts.offlineSchema)
  assert.deepEqual(config.packs, await readJson(join(site, 'offline-packs.json')))
  for (const pack of config.packs) {
    assert.equal(pack.appVersion, release.version)
    assert.equal(pack.schema, config.offlineSchema)
    assert.equal(pack.identifier, config.identifier)
    assert.equal(
      pack.bytes,
      pack.files.reduce((sum, path) => sum + release.files.find((f) => f.path === path).bytes, 0),
    )
  }
  const licenses = await readJson(join(site, 'licenses/runtime.json'))
  assert(
    licenses.some((item) => item.name === 'tesseract.js-core' && item.version === release.contracts.ocrCore),
  )
  for (const notice of [
    'tesseract',
    'leptonica',
    'libjpeg',
    'libpng',
    'libtiff',
    'libwebp',
    'openlibm',
    'giflib',
    'zlib',
  ]) {
    assert((await fileDigest(join(site, 'licenses', 'ocr', notice + '.txt'))).bytes > 0)
  }
  assert(licenses.some((item) => item.name === 'pdfjs-dist'))
  assert(licenses.some((item) => item.name === '@pdf-lib/fontkit'))
  for (const record of licenses) {
    assert(record.license && record.notices.length)
    for (const name of record.notices) {
      assert(safeMember(name))
      assert((await fileDigest(join(site, 'licenses', name))).bytes > 0)
    }
  }
}

try {
  const expectedSums = release.packages.map((file) => `${file.sha256}  ${file.name}\n`).join('')
  assert.equal(await readFile(join(directory, 'SHA256SUMS'), 'utf8'), expectedSums)
  for (const file of release.packages) {
    assert.equal(file.name, `utility404-${file.kind}-${versionName}.zip`)
    const path = join(directory, file.name)
    assert.deepEqual(await fileDigest(path), { bytes: file.bytes, sha256: file.sha256 })
    execFileSync('unzip', ['-tq', path], { stdio: 'ignore' })
    const names = execFileSync('unzip', ['-Z1', path], { encoding: 'utf8' }).trimEnd().split('\n')
    assert(names.every(safeMember))
    assert.equal(new Set(names).size, names.length)
    const destination = join(temp, file.kind)
    await mkdir(destination)
    execFileSync('unzip', ['-q', path, '-d', destination])
    const files = await inventory(destination)
    const web = file.kind === 'web-pwa'
    if (web || file.kind === 'self-hosted') {
      await checkSite(web ? destination : join(destination, 'site'))
      if (!web) assert(files.some((file) => file.path === 'serve.mjs'))
    } else if (file.kind === 'source') {
      const prefix = `utility404-${versionName}/`
      assert(names.every((name) => name.startsWith(prefix)))
      const required = [
        'LICENSE',
        'README.md',
        'package-lock.json',
        'src/app/App.tsx',
        'sdk/index.ts',
        'scripts/plugin.mjs',
        'scripts/tdk.mjs',
        'catalog/r11.json',
        'catalog/stable.json',
        'catalog/versions.lock.json',
        'catalog/reviews.json',
        'docs/releases/TOOL_VERSIONS.md',
        'docs/maintenance/MAINTAINER_PLAYBOOK.md',
        'docs/development/TOOL_DEVELOPMENT.md',
        'scripts/versions.mjs',
        'scripts/verify-artifacts.mjs',
        'src/ocr/assets.json',
        'tests/integration/sdk.test.ts',
        'AUDIT_REMEDIATION.md',
        'tests/e2e/stabilization.spec.ts',
      ]
      for (const name of required) assert(names.includes(prefix + name), `Missing source file ${name}`)
      assert.equal((await readJson(join(destination, prefix, 'package.json'))).version, release.version)
      assert.deepEqual(await fileDigest(join(destination, prefix, 'package-lock.json')), release.packageLock)
      const installed = await readJson(join(destination, prefix, 'package-lock.json'))
      assert.equal(installed.version, release.version)
      assert.equal(installed.packages[''].version, release.version)
      const lock = await readJson(join(destination, prefix, 'catalog/versions.lock.json'))
      assert.deepEqual(release.toolVersions, lock.versions)
      assert.deepEqual(release.contracts, lock.contracts)
      assert.deepEqual(release.extensions, lock.official)
      assert.deepEqual(
        Object.keys(release.toolVersions).sort(),
        Object.keys(await readJson(join(destination, prefix, 'catalog/stable.json'))).sort(),
      )
      const assets = await readJson(join(destination, prefix, 'src/ocr/assets.json'))
      for (const [name, asset] of Object.entries(assets)) {
        assert(safeMember(name))
        assert.deepEqual(await fileDigest(join(temp, 'web-pwa', 'ocr', name)), {
          bytes: asset.bytes,
          sha256: asset.sha256,
        })
      }
      const archiveComment = execFileSync('unzip', ['-z', path], { encoding: 'utf8' })
        .trimEnd()
        .split('\n')
        .at(-1)
      assert.equal(archiveComment, release.commit)
    } else {
      assert.deepEqual(
        await inventory(join(destination, 'site', 'licenses')),
        await inventory(join(temp, 'web-pwa', 'licenses')),
      )
      const pack = await readJson(join(destination, 'PACK.json'))
      assert.equal(pack.version, release.version)
      assert.equal(pack.tag, release.tag)
      assert.equal(pack.commit, release.commit)
      assert.equal(pack.build, release.entrypoint.sha256)
      assert.equal(file.kind, `offline-${pack.pack}`)
      const manifest = await readJson(join(temp, 'web-pwa', 'offline-packs.json'))
      assert.deepEqual(
        pack.files.map((entry) => entry.path),
        manifest.find((entry) => entry.id === pack.pack).files,
      )
      const byPath = new Map(release.files.map((entry) => [entry.path, entry]))
      for (const entry of pack.files) {
        assert.deepEqual(entry, byPath.get(entry.path))
        assert.deepEqual(await fileDigest(join(destination, 'site', entry.path)), {
          bytes: entry.bytes,
          sha256: entry.sha256,
        })
      }
      for (const [name, entry] of byPath) {
        if (name.startsWith('licenses/'))
          assert.deepEqual(await fileDigest(join(destination, 'site', name)), {
            bytes: entry.bytes,
            sha256: entry.sha256,
          })
      }
    }
    checks.push({
      package: file.name,
      files: files.length,
      validity: 'SHA-256, CRC, safe relative paths, declared contents',
    })
  }

  const browser = await chromium.launch()
  const smoke = []
  try {
    for (const kind of ['web-pwa', 'self-hosted']) {
      const site = kind === 'web-pwa' ? join(temp, kind) : join(temp, kind, 'site')
      const prefix = kind === 'web-pwa' ? '' : 'utility404'
      const server = await startStatic({ root: site, prefix })
      const context = await browser.newContext()
      try {
        const headers = await fetch(server.url, { method: 'HEAD' })
        assert.equal(headers.status, 200)
        assert.equal(headers.headers.get('content-security-policy'), "frame-ancestors 'none'")
        assert.equal(headers.headers.get('x-frame-options'), 'DENY')
        assert.equal(headers.headers.get('x-content-type-options'), 'nosniff')
        assert.equal(headers.headers.get('referrer-policy'), 'no-referrer')
        assert.equal(
          headers.headers.get('permissions-policy'),
          'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        )
        const embedding = await context.newPage()
        const blocked = embedding.waitForEvent('console', {
          predicate: (message) =>
            message.text().includes("frame-ancestors 'none'") && message.text().includes('blocked'),
          timeout: 8000,
        })
        await embedding.setContent(`<iframe src="${server.url}"></iframe>`)
        await blocked
        await embedding.close()
        const page = await context.newPage()
        await page.goto(`${server.url}#/tool/json-formatter`)
        await page.getByLabel('JSON input', { exact: true }).fill('{"packed":true}')
        await page.getByRole('button', { name: 'Run tool', exact: true }).click()
        await page.waitForFunction(() =>
          document.querySelector('[aria-label="Result text"]')?.value.includes('"packed": true'),
        )
        await page.waitForFunction(() => navigator.serviceWorker?.controller)
        assert.equal(
          await page.evaluate(async () => (await (await fetch('./app.webmanifest')).json()).name),
          'Utility404',
        )
        await context.setOffline(true)
        await page.reload()
        await page.getByLabel('JSON input', { exact: true }).fill('{"offline":true}')
        await page.getByRole('button', { name: 'Run tool', exact: true }).click()
        await page.waitForFunction(() =>
          document.querySelector('[aria-label="Result text"]')?.value.includes('"offline": true'),
        )
        smoke.push({
          package: kind,
          prefix: prefix || '/',
          checks: [
            'worker output',
            'manifest',
            'offline reload and processing',
            'anti-embedding, nosniff, referrer and permissions response headers',
            'Chromium blocked a frame',
          ],
        })
      } finally {
        await context.close()
        await server.close()
      }
    }
    await writeFile(
      join(directory, 'VERIFICATION.json'),
      writeJson({ commit: release.commit, chromium: browser.version(), checks, smoke }),
    )
    console.log(
      `Verified ${checks.length} archives and ${smoke.length} packed site installs, including subdirectory offline processing and response headers.`,
    )
  } finally {
    await browser.close()
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
