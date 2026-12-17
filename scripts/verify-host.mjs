// Run only against a known Utility404 URL approved for a full build comparison.
// Fetch paths from the local build, never from a remote manifest.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { extname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { inventory } from './release-integrity.mjs'

const types = {
  '.html': ['text/html'],
  '.js': ['text/javascript', 'application/javascript'],
  '.mjs': ['text/javascript', 'application/javascript'],
  '.css': ['text/css'],
  '.json': ['application/json'],
  '.webmanifest': ['application/manifest+json', 'application/json'],
  '.wasm': ['application/wasm'],
}
const headers = {
  'content-security-policy': "frame-ancestors 'none'",
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}

export function checkHeaders(response) {
  assert.equal(response.status, 200, response.url)
  for (const [name, value] of Object.entries(headers)) {
    assert.equal(response.headers.get(name), value, response.url + ' ' + name)
  }
}

async function compare(url, file) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  try {
    checkHeaders(response)
    const accepted = types[extname(file.path)]
    const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
    if (accepted) assert(accepted.includes(mime), url + ' unexpected MIME type ' + mime)
    if (['index.html', 'sw.js'].includes(file.path)) {
      const cache = (response.headers.get('cache-control') ?? '')
        .toLowerCase()
        .split(',')
        .map((v) => v.trim())
      assert(
        !cache.includes('immutable') && cache.some((v) => ['no-store', 'no-cache', 'max-age=0'].includes(v)),
        url + ' expected revalidation, got ' + cache.join(', '),
      )
    }
    const hash = createHash('sha256')
    let bytes = 0
    for await (const chunk of response.body) {
      bytes += chunk.byteLength
      assert(bytes <= file.bytes, url + ' oversized response')
      hash.update(chunk)
    }
    assert.equal(bytes, file.bytes, url + ' length')
    assert.equal(hash.digest('hex'), file.sha256, url + ' SHA-256')
  } finally {
    if (!response.bodyUsed) await response.body?.cancel()
  }
}

export async function verifyHost(base, files) {
  const url = new URL(base)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  assert(url.protocol === 'https:' || (local && url.protocol === 'http:'), 'Use HTTPS or loopback HTTP')
  assert(
    !url.username && !url.password && !/[?#]/.test(url.href),
    'Use a public URL without credentials, query or fragment',
  )
  assert(url.pathname.endsWith('/'), 'Include the final slash of the app directory')
  const index = files.find((f) => f.path === 'index.html')
  assert(index && files.some((f) => f.path === 'sw.js'), 'Expected a built app with index.html and sw.js')
  await compare(url, index)
  for (const file of files) await compare(new URL(file.path, url), file)
  return { url: url.href, files: files.length, responses: files.length + 1 }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , url, directory = 'dist'] = process.argv
  assert(url, 'Pass an approved app URL including the final slash, then the matching local build path')
  console.log(JSON.stringify(await verifyHost(url, await inventory(resolve(directory)))))
}
