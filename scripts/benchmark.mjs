import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { performance } from 'node:perf_hooks'
import { gzipSync } from 'node:zlib'

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }
const dist = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
const script = html.match(/src="\.\/([^"]+\.js)"/)?.[1]
const css = html.match(/href="\.\/([^"]+\.css)"/)?.[1]
const assetSize = async file => file ? gzipSync(await readFile(new URL(file, dist))).length : undefined
const server = createServer(async (request, response) => {
  const route = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1) || 'index.html'
  if (!/^[a-z\d._/-]+$/i.test(route) || route.split('/').includes('..')) { response.writeHead(404).end(); return }
  try {
    const body = await readFile(new URL(route, dist))
    response.writeHead(200, { 'Content-Type': mime[extname(route)] ?? 'application/octet-stream' }).end(body)
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const target = `http://127.0.0.1:${server.address().port}/`
const standardImage = await readFile(new URL('assets/toolkit.webp', dist))
const med = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const summarize = samples => ({
  headingMs: Math.round(med(samples.map(value => value.headingMs))),
  resizeSixMs: Math.round(med(samples.map(value => value.resizeSixMs))),
  mainHeapMiB: Number((med(samples.map(value => value.heapBytes)) / 1024 ** 2).toFixed(1)),
  frameGapMs: Math.round(med(samples.map(value => value.frameGapMs))),
  samples,
})
async function measure(rate, limited) {
  const browser = await chromium.launch({ args: limited ? ['--js-flags=--max-old-space-size=128'] : [] })
  const version = browser.version()
  try {
    const samples = []
    for (let attempt = 0; attempt < 3; attempt++) {
      const context = await browser.newContext({ serviceWorkers: 'block', viewport: limited ? { width: 390, height: 844 } : { width: 1440, height: 900 } })
      const page = await context.newPage()
      const client = await context.newCDPSession(page)
      await client.send('Emulation.setCPUThrottlingRate', { rate })
      await client.send('Performance.enable')
      const start = performance.now()
      await page.goto(target, { waitUntil: 'domcontentloaded' })
      await page.getByRole('heading', { name: /Everything you need/ }).waitFor()
      const headingMs = performance.now() - start

      await page.goto(`${target}#/tool/image-resize`)
      await page.getByLabel('Choose files', { exact: true }).setInputFiles(Array.from({ length: 6 }, (_, index) => ({ name: `toolkit-${index}.webp`, mimeType: 'image/webp', buffer: standardImage })))
      await page.getByLabel('Width (pixels)').fill('400')
      await page.getByLabel('Height (pixels)').fill('300')
      await page.evaluate(() => {
        window.__utilityFrameTimes = []
        const frame = time => {
          if (!window.__utilityFrameTimes) return
          window.__utilityFrameTimes.push(time)
          requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
      const resizeStart = performance.now()
      await page.getByRole('button', { name: 'Run tool', exact: true }).click()
      await page.getByRole('button', { name: 'Download toolkit-5-resize.png' }).waitFor()
      const resizeSixMs = performance.now() - resizeStart
      const frameGapMs = await page.evaluate(() => {
        const frames = window.__utilityFrameTimes ?? []
        window.__utilityFrameTimes = undefined
        return Math.max(0, ...frames.slice(1).map((time, index) => time - frames[index]))
      })
      const { metrics } = await client.send('Performance.getMetrics')
      const heapBytes = metrics.find(item => item.name === 'JSHeapUsedSize')?.value ?? NaN
      if (!Number.isFinite(heapBytes) || frameGapMs === 0) throw new Error('No usable browser measurements were collected.')
      samples.push({ headingMs, resizeSixMs, heapBytes, frameGapMs })
      await context.close()
    }
    return { version, rate, oldSpaceMiB: limited ? 128 : 'default', ...summarize(samples) }
  } finally { await browser.close() }
}

try {
  const baseline = await measure(1, false)
  const constrained = await measure(4, true)
  console.log(JSON.stringify({ shellJsGzipBytes: await assetSize(script), shellCssGzipBytes: await assetSize(css), baseline, constrained }, null, 2))
} finally {
  server.closeAllConnections()
  await new Promise(resolve => server.close(resolve))
}
