import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { availableParallelism, arch, platform, release, totalmem } from 'node:os'
import { performance } from 'node:perf_hooks'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { startStatic } from './serve-static.mjs'
import { browserTreePss, workerMemory } from './benchmark-memory.mjs'

const dist = process.argv[2] ? pathToFileURL(process.argv[2] + '/') : new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
const script = html.match(/src="\.\/([^"]+\.js)"/)?.[1]
const css = html.match(/href="\.\/([^"]+\.css)"/)?.[1]
const bytes = async (file) => (await readFile(new URL(file, dist))).length
const gzip = async (file) => gzipSync(await readFile(new URL(file, dist))).length
const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const server = await startStatic({ root: fileURLToPath(dist) })
const standard = await readFile(new URL('../tests/fixtures/toolkit.webp', import.meta.url))
const large = await readFile(new URL('../tests/fixtures/audit-5mp.png', import.meta.url))
const pdf = await readFile(new URL('../tests/fixtures/audit-pages.pdf', import.meta.url))
const attempts = 3
const cgroup = async (name) =>
  process.platform === 'linux'
    ? readFile(`/sys/fs/cgroup/${name}`, 'utf8').then(
        (value) => value.trim(),
        () => null,
      )
    : null
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
const ms = (time) => Math.round(time * 10) / 10
const MiB = 1024 ** 2
const profiles = [
  {
    name: 'local desktop',
    cpu: 1,
    latencyMs: 0,
    downloadBytesPerSecond: -1,
    uploadBytesPerSecond: -1,
    viewport: { width: 1440, height: 900 },
  },
  {
    name: 'constrained mobile emulation',
    cpu: 4,
    latencyMs: 40,
    downloadBytesPerSecond: 750_000,
    uploadBytesPerSecond: 250_000,
    oldSpaceMiB: 128,
    viewport: { width: 390, height: 844 },
  },
]

async function documentStartup(page) {
  const start = performance.now()
  await page.goto(server.url, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { name: /Everything you need/ }).waitFor()
  const headingMs = ms(performance.now() - start)
  await page.waitForLoadState('load')
  const { transferBytes, items, headingAtMs } = await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource')
    const navigation = performance.getEntriesByType('navigation')[0]
    return {
      items: entries.length,
      headingAtMs: performance.now(),
      transferBytes: [navigation, ...entries].reduce((sum, entry) => sum + entry.transferSize, 0),
    }
  })
  return { headingMs, loadObservedMs: ms(headingAtMs), transferBytes, resources: items }
}

async function frameAndHeap(page, client, action, worker, pid) {
  const browserPssBefore = await browserTreePss(pid)
  worker.start()
  await page.evaluate(() => {
    window.__utilityFrameTimes = []
    function tick(time) {
      if (!window.__utilityFrameTimes) return
      window.__utilityFrameTimes.push(time)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  let peak = 0
  let active = true
  let samples = 0
  function sample() {
    worker.sample()
    return client.send('Runtime.getHeapUsage').then((heap) => {
      peak = Math.max(peak, heap.usedSize)
      samples++
    })
  }
  const watcher = (async () => {
    while (active) {
      await sample()
      await new Promise((resolve) => setTimeout(resolve, 30))
    }
  })()
  try {
    const start = performance.now()
    await action()
    const elapsedMs = ms(performance.now() - start)
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await sample()
    const frames = await page.evaluate(() => {
      const values = window.__utilityFrameTimes
      window.__utilityFrameTimes = undefined
      return values.slice(1).map((time, index) => time - values[index])
    })
    if (!frames.length || !peak) throw new Error('No frame or main-heap sample collected.')
    return {
      elapsedMs,
      longestFrameGapMs: ms(Math.max(...frames)),
      frameSamples: frames.length,
      mainJSHeapPeakBytes: peak,
      heapSamples: samples,
      ...worker.stop(),
      browserPssBefore,
      browserPssAfter: await browserTreePss(pid),
    }
  } finally {
    active = false
    await watcher
  }
}

const run = (page) => page.getByRole('button', { name: 'Run tool', exact: true }).click()
const input = (page) => page.getByLabel('Choose files', { exact: true })
async function resize(page, files, result) {
  await page.goto(`${server.url}#/tool/image-resize`)
  await input(page).setInputFiles(files)
  await page.getByLabel('Width (pixels)').fill('400')
  await page.getByLabel('Height (pixels)').fill('300')
  return async () => {
    await run(page)
    await page.getByRole('button', { name: `Download ${result}`, exact: true }).waitFor()
  }
}

async function measure(profile) {
  const browserServer = await chromium.launchServer({
    args: profile.oldSpaceMiB ? [`--js-flags=--max-old-space-size=${profile.oldSpaceMiB}`] : [],
  })
  const browser = await chromium.connect(browserServer.wsEndpoint())
  const worker = await workerMemory(browser, server.url)
  const pid = browserServer.process().pid
  const measureJob = (page, client, action) => frameAndHeap(page, client, action, worker, pid)
  try {
    const samples = []
    for (let attempt = 0; attempt < attempts; attempt++) {
      const context = await browser.newContext({
        serviceWorkers: 'block',
        viewport: profile.viewport,
        isMobile: !!profile.oldSpaceMiB,
        hasTouch: !!profile.oldSpaceMiB,
      })
      try {
        const page = await context.newPage()
        const client = await context.newCDPSession(page)
        await client.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu })
        await client.send('Network.enable')
        await client.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: profile.latencyMs,
          downloadThroughput: profile.downloadBytesPerSecond,
          uploadThroughput: profile.uploadBytesPerSecond,
        })
        const cold = await documentStartup(page)
        const warm = await documentStartup(page)
        const device = await page.evaluate(() => ({
          logicalProcessors: navigator.hardwareConcurrency,
          reportedMemoryGiB: navigator.deviceMemory ?? null,
        }))
        const resizeSix = await measureJob(
          page,
          client,
          await resize(
            page,
            Array.from({ length: 6 }, (_, index) => ({
              name: `toolkit-${index}.webp`,
              mimeType: 'image/webp',
              buffer: standard,
            })),
            'toolkit-5-resize.png',
          ),
        )
        const resize5MP = await measureJob(
          page,
          client,
          await resize(
            page,
            { name: 'audit-5mp.png', mimeType: 'image/png', buffer: large },
            'audit-5mp-resize.png',
          ),
        )
        await page.goto(`${server.url}#/tool/preview-pdf`)
        const preview = async () => {
          await input(page).setInputFiles({
            name: 'audit-pages.pdf',
            mimeType: 'application/pdf',
            buffer: pdf,
          })
          await run(page)
          await page.getByAltText('Preview of audit-pages-page-1.png', { exact: true }).waitFor()
        }
        const pdfFirst = await measureJob(page, client, preview)
        const pdfRepeat = await measureJob(page, client, preview)
        samples.push({ attempt: attempt + 1, device, cold, warm, resizeSix, resize5MP, pdfFirst, pdfRepeat })
      } finally {
        await context.close()
      }
    }
    const summary = Object.fromEntries(
      ['cold', 'warm', 'resizeSix', 'resize5MP', 'pdfFirst', 'pdfRepeat'].map((key) => {
        const metrics = [...new Set(samples.flatMap((sample) => Object.keys(sample[key])))]
        return [
          key,
          Object.fromEntries(
            metrics.flatMap((metric) => {
              const numbers = samples.map((sample) => sample[key][metric]).filter(Number.isFinite)
              return numbers.length ? [[metric, median(numbers)]] : []
            }),
          ),
        ]
      }),
    )
    return { ...profile, browser: browser.version(), sampleCount: attempts, summary, samples }
  } finally {
    await worker.close()
    await browser.close()
    await browserServer.close()
  }
}

try {
  const results = []
  for (const profile of profiles) results.push(await measure(profile))
  console.log(
    JSON.stringify(
      {
        entrypointSha256: sha256(html),
        environment: {
          browserMode: 'headless Chromium',
          node: process.version,
          platform: platform(),
          kernel: release(),
          arch: arch(),
          logicalCPUs: availableParallelism(),
          systemRAMReportedMiB: Math.round(totalmem() / MiB),
          cgroupCPUQuota: await cgroup('cpu.max'),
          cgroupMemoryLimit: await cgroup('memory.max'),
        },
        methodology: {
          cold: 'First navigation in a fresh browser context with an empty HTTP cache and service workers disabled.',
          warm: 'Second navigation in the same context, using normal HTTP cache behavior for hashed assets.',
          timing:
            'Heading visible, or click Run to downloadable output. PDF includes input selection and rendering.',
          frameGap:
            'Longest observed animation frame interval while the action ran, including two trailing rendering opportunities.',
          memory:
            'Runtime.getHeapUsage samples the page main isolate and same-origin workers that live long enough for discovery. The worker peak is the largest individual sample across observed workers. Linux browser process-tree PSS includes JS and native allocations with shared pages weighted proportionally; it cannot attribute decoder or GPU bytes. Missing samples are null. The V8 old-space flag does not cap native or total browser memory.',
        },
        fixtures: {
          toolkit: { dimensions: [800, 600], bytes: standard.length, copies: 6 },
          raster5MP: { dimensions: [large.readUInt32BE(16), large.readUInt32BE(20)], bytes: large.length },
          pdf: { pages: 2, bytes: pdf.length },
        },
        shell: {
          script,
          jsBytes: await bytes(script),
          jsGzipBytes: await gzip(script),
          cssGzipBytes: await gzip(css),
        },
        profiles: results,
      },
      null,
      2,
    ),
  )
} finally {
  await server.close()
}
