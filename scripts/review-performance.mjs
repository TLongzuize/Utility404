// Alternate the two builds. Count fonts and artwork even when they finish after load.
import { chromium } from 'playwright'
import { startStatic } from './serve-static.mjs'

if (!process.argv[2]) throw new Error('Provide the extracted R4 Web/PWA folder.')
const roots = [process.argv[2], process.argv[3] ?? 'dist']
const servers = await Promise.all(roots.map((root) => startStatic({ root })))
const profile = { width: 390, height: 844 }
const network = { offline: false, latency: 40, downloadThroughput: 750000, uploadThroughput: 250000 }
const browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=128'] })
const data = { r4: [], studio: [] }
const ms = (value) => Math.round(value * 10) / 10
async function sample(server) {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: profile,
    isMobile: true,
    hasTouch: true,
    colorScheme: 'light',
    locale: 'en',
  })
  try {
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', network)
    const home = async () => {
      const background = page.waitForResponse((r) => /\/(studio-day\.png|toolkit\.webp)$/.test(r.url()))
      await page.goto(server.url)
      await page.locator('main h1').waitFor()
      await (await background).finished()
      return page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((img) => img.decode()))
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        const entries = [
          ...performance.getEntriesByType('navigation'),
          ...performance.getEntriesByType('resource'),
        ]
        return {
          settledMs: Math.round(performance.now()),
          firstContentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
          transferBytes: entries.reduce((n, entry) => n + entry.transferSize, 0),
          resources: entries.map((r) => [new URL(r.name).pathname, r.decodedBodySize]),
        }
      })
    }
    const cold = await home()
    const warm = await home()
    const field = page.getByRole('searchbox', { name: 'Find a tool' })
    await field.focus()
    const start = performance.now()
    await field.fill('image resizer')
    await field.press('Enter')
    await page.locator('.catalog-search').waitFor()
    await page.locator('.tool-card-link[href="#/tool/image-resize"]').first().waitFor()
    return { cold, warm, searchMs: ms(performance.now() - start) }
  } finally {
    await context.close()
  }
}
try {
  for (let i = 0; i < 5; i++) {
    for (const index of i % 2 ? [1, 0] : [0, 1]) {
      data[index ? 'studio' : 'r4'].push(await sample(servers[index]))
    }
  }
  console.log(
    JSON.stringify(
      { browser: browser.version(), profile, network, cpuRate: 4, oldSpaceMiB: 128, data },
      null,
      2,
    ),
  )
} finally {
  await browser.close()
  await Promise.all(servers.map((server) => server.close()))
}
