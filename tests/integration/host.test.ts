import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, expect, test } from 'vitest'
import vercel from '../../vercel.json'

const run = promisify(execFile)
const index = '<title>Utility404</title>'
const worker = 'self.ready = true'
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))
const requests: string[] = []
const server = createServer((req, res) => {
  const path = req.url ?? ''
  requests.push(path)
  const js = path.endsWith('/sw.js')
  if (js && path.startsWith('/redirect/')) return res.writeHead(302, { Location: '/other' }).end()
  if (!path.startsWith('/unprotected/')) {
    for (const [name, value] of Object.entries(headers)) res.setHeader(name, value)
  }
  res.setHeader('Cache-Control', js && path.startsWith('/stale/') ? 'max-age=3600, immutable' : 'no-cache')
  res.setHeader('Content-Type', js && !path.startsWith('/fallback/') ? 'application/javascript' : 'text/html')
  res.end(js ? (path.startsWith('/changed/') ? worker.toUpperCase() : worker) : index)
})
let root: string
let base: string
const verify = (path: string) => run(process.execPath, ['scripts/verify-host.mjs', base + path, root])

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'utility404-host-'))
  await writeFile(join(root, 'index.html'), index)
  await writeFile(join(root, 'sw.js'), worker)
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  const address = server.address()
  if (!address || typeof address === 'string') throw Error('Missing test server port')
  base = 'http://127.0.0.1:' + address.port
})
afterAll(async () => {
  server.close()
  await rm(root, { recursive: true, force: true })
})

test('release comparison requests the entry route and exact files inside the app directory', async () => {
  requests.length = 0
  const { stdout } = await verify('/Utility404/')
  expect(JSON.parse(stdout)).toEqual({ url: base + '/Utility404/', files: 2, responses: 3 })
  expect(requests).toEqual(['/Utility404/', '/Utility404/index.html', '/Utility404/sw.js'])
})
test.each([
  ['/changed/', 'SHA-256'],
  ['/fallback/', 'unexpected MIME'],
  ['/stale/', 'expected revalidation'],
  ['/unprotected/', 'content-security-policy'],
  ['/redirect/', 'fetch failed'],
  ['/Utility404/?preview', 'without credentials'],
  ['/Utility404', 'final slash'],
])('release comparison rejects %s', async (path, reason) => {
  requests.length = 0
  await expect(verify(path)).rejects.toMatchObject({ stderr: expect.stringContaining(reason) })
  expect(requests).not.toContain('/other')
})
