/* Configuration is prepended by build-offline.mjs. */
/* global UTILITY_BUILD */
const prefix = `utility404:${self.registration.scope}:`
const coreName = `${prefix}${UTILITY_BUILD.identifier}:app`
const runtimeName = `${prefix}${UTILITY_BUILD.identifier}:tools`
const packName = (id) => `${prefix}${UTILITY_BUILD.identifier}:pack:${id}`
const uri = (path) => new URL(path, self.registration.scope).href
const core = new Set(UTILITY_BUILD.core.map(uri))
const assets = new Set(UTILITY_BUILD.assets.map(uri))
const packs = new Map(UTILITY_BUILD.packs.map((pack) => [pack.id, pack]))
const pending = new Set()
const engines = new Map(Object.entries(UTILITY_BUILD.engines))
let generation = 0
const index = uri('index.html')
const scopePath = new URL(self.registration.scope).pathname
const indexPath = new URL(index).pathname

// Hosts may serve an HTML login or error page with HTTP 200 for a missing
// module. Treat that as an unavailable asset, including during pack installs.
function validAsset(response, url) {
  if (!response || response.status !== 200 || response.redirected || response.type !== 'basic') return false
  const type = (response.headers.get('content-type') ?? '').toLowerCase()
  if (url === index) return type.startsWith('text/html')
  if (/\.m?js$/.test(url)) return /(?:java|ecma)script/.test(type)
  if (url.endsWith('.css')) return type.startsWith('text/css')
  return !type.includes('text/html')
}

async function prepareShell() {
  const cache = await caches.open(coreName)
  const existing = new Set((await cache.keys()).map((request) => request.url))
  const missing = [...core].filter((url) => !existing.has(url))
  // Consume each response immediately. Waiting for every header before
  // draining bodies can exhaust the per-host HTTP/1.1 connections.
  for (let offset = 0; offset < missing.length; offset += 6) {
    const results = await Promise.allSettled(
      missing.slice(offset, offset + 6).map(async (url) => {
        const response = await fetch(url, { cache: 'reload', redirect: 'error' })
        if (!validAsset(response, url)) throw new Error('Invalid application resource.')
        await cache.put(url, response)
      }),
    )
    const failure = results.find((result) => result.status === 'rejected')
    if (failure) throw failure.reason
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    prepareShell().catch(async (error) => {
      await caches.delete(coreName)
      throw error
    }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([coreName, runtimeName, ...UTILITY_BUILD.packs.map((pack) => packName(pack.id))])
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && !keep.has(name)) await caches.delete(name)
      await self.clients.claim()
    })(),
  )
})

async function cachedAsset(request) {
  const shell = await caches.open(coreName)
  const own = await shell.match(request.url, { ignoreVary: true })
  if (own) return own
  for (const pack of packs.values()) {
    const cache = await caches.keys()
    if (!cache.includes(packName(pack.id)) || pending.has(pack.id)) continue
    const hit = await (await caches.open(packName(pack.id))).match(request.url, { ignoreVary: true })
    if (hit) return hit
  }
  const cache = await caches.open(runtimeName)
  return cache.match(request.url, { ignoreVary: true })
}
async function asset(request, revision = generation) {
  const existing = await cachedAsset(request)
  if (existing) return existing
  const response = await fetch(request)
  if (validAsset(response, request.url) && revision === generation) {
    try {
      const cache = await caches.open(runtimeName)
      if (revision === generation) await cache.put(request, response.clone())
    } catch {
      /* Storage quota can prevent caching. */
    }
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  const url = new URL(request.url)
  // SVG <use> can include the symbol fragment. Only the file is a cache key.
  url.hash = ''
  if (request.mode === 'navigate' && (url.pathname === scopePath || url.pathname === indexPath)) {
    const fallback = async () =>
      (await (await caches.open(coreName)).match(index, { ignoreVary: true })) ?? Response.error()
    const navigate = async () => {
      if (!self.navigator.onLine) return fallback()
      try {
        const response = await fetch(request)
        if (response.status >= 500) {
          const cached = await fallback()
          return cached.ok ? cached : response
        }
        return response
      } catch {
        return fallback()
      }
    }
    event.respondWith(navigate())
  } else if (assets.has(url.href)) event.respondWith(asset(request))
})

async function prepareEngine(id) {
  const files = engines.get(id)
  if (!files) throw new Error('Unknown tool engine.')
  const revision = generation
  for (const path of files) {
    if (revision !== generation) return
    await asset(new Request(uri(path)), revision)
  }
}

async function status() {
  const names = new Set(await caches.keys())
  const cached = new Set(
    names.has(coreName) ? (await (await caches.open(coreName)).keys()).map((request) => request.url) : [],
  )
  const shell = [...core].every((url) => cached.has(url))
  const saved = new Set(
    names.has(runtimeName)
      ? (await (await caches.open(runtimeName)).keys()).map((request) => request.url)
      : [],
  )
  const prepared = [...engines]
    .filter(([, files]) => files.every((file) => saved.has(uri(file))))
    .map(([id]) => id)
  const runtime = saved.size
  const results = []
  for (const pack of packs.values()) {
    const count = names.has(packName(pack.id))
      ? (await (await caches.open(packName(pack.id))).keys()).length
      : 0
    results.push({
      id: pack.id,
      count: pack.files.length,
      bytes: pack.bytes,
      installed: count === pack.files.length && !pending.has(pack.id),
    })
  }
  return { packs: results, runtime, shell, prepared, build: UTILITY_BUILD.identifier }
}

async function installPack(id, progress) {
  const pack = packs.get(id)
  if (!pack) throw new Error('Unknown offline pack.')
  if (pending.has(id)) throw new Error('This pack is already installing.')
  pending.add(id)
  try {
    const cache = await caches.open(packName(id))
    let done = 0
    for (let offset = 0; offset < pack.files.length; offset += 6) {
      const batch = await Promise.allSettled(
        pack.files.slice(offset, offset + 6).map(async (name) => {
          const url = uri(name)
          if (!(await cache.match(url, { ignoreVary: true }))) {
            const request = new Request(url)
            const response = (await cachedAsset(request)) ?? (await fetch(request))
            if (!validAsset(response, url))
              throw new Error(
                'An offline pack asset could not be downloaded. Reconnect and try installing the pack again.',
              )
            const digest = UTILITY_BUILD.integrity[name]
            if (digest) {
              const bytes = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer())
              if (
                Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('') !== digest
              )
                throw Error('Corrupt OCR resource')
            }
            await cache.put(url, response)
          }
          progress(++done, pack.files.length)
        }),
      )
      const failed = batch.find((result) => result.status === 'rejected')
      if (failed) throw failed.reason
    }
  } catch (error) {
    await caches.delete(packName(id))
    throw error
  } finally {
    pending.delete(id)
  }
}

self.addEventListener('message', (event) => {
  if (!event.source?.url?.startsWith(self.registration.scope)) return
  if (event.data?.type === 'activate-update') {
    event.waitUntil(self.skipWaiting())
    return
  }
  const port = event.ports[0]
  if (!port) return
  event.waitUntil(
    (async () => {
      try {
        if (event.data?.type === 'install-pack')
          await installPack(event.data.id, (done, total) =>
            port.postMessage({ type: 'progress', done, total }),
          )
        else if (event.data?.type === 'repair-shell') await prepareShell()
        else if (event.data?.type === 'prepare-engine') await prepareEngine(event.data.id)
        else if (event.data?.type === 'remove-pack') {
          const id = event.data.id
          if (pending.size || !packs.has(id)) throw new Error('Invalid or busy offline pack.')
          generation++
          await caches.delete(packName(id))
          const runtime = await caches.open(runtimeName)
          for (const path of packs.get(id).files) await runtime.delete(uri(path))
        } else if (event.data?.type === 'clear-tools') {
          if (pending.size) throw new Error('Wait until pack installation finishes.')
          generation++
          for (const name of [runtimeName, ...UTILITY_BUILD.packs.map((pack) => packName(pack.id))])
            await caches.delete(name)
        } else if (event.data?.type !== 'status') throw new Error('Unknown offline request.')
        port.postMessage({ type: 'status', value: await status() })
        if (event.data?.type !== 'status') {
          for (const client of await self.clients.matchAll({ type: 'window' }))
            client.postMessage({ type: 'cache-status-changed' })
        }
      } catch (error) {
        port.postMessage({
          type: 'error',
          message: error instanceof Error ? error.message : 'Offline cache operation failed.',
        })
      } finally {
        port.close()
      }
    })(),
  )
})
