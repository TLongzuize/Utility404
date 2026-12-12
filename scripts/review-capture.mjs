import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { chromium } from 'playwright'
import { startStatic } from './serve-static.mjs'

const folder = resolve(process.argv[2] || 'release/studio-review/after')
const root = resolve(process.argv[3] || 'dist')
const server = await startStatic({ root })
const browser = await chromium.launch()
const shots = []
await mkdir(folder, { recursive: true })
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    for (const [language, colorScheme] of [
      ['en', 'light'],
      ['vi', 'dark'],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        colorScheme,
        locale: language,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
        isMobile: width < 600,
        hasTouch: width < 600,
      })
      await page.addInitScript((lang) => localStorage.setItem('utility404.language', lang), language)
      for (const route of [
        'home',
        'tools',
        'tool/image-resize',
        'tool/json-formatter',
        'workflows',
        'workspace',
        'privacy',
        'settings',
      ]) {
        await page.goto(server.url + '#/' + route)
        await page.locator('main h1').waitFor()
        if (language === 'vi')
          await page.waitForFunction(() => document.querySelector('main h1').innerText.match(/[À-ỹ]/))
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
        })
        const file = width + '-' + language + '-' + colorScheme + '-' + route.replace('/', '-') + '.png'
        await page.screenshot({ path: join(folder, file), animations: 'disabled' })
        shots.push({
          file,
          width,
          height,
          ...(await page.evaluate(() => ({
            heading: document.querySelector('main h1').innerText,
            pageHeight: document.documentElement.scrollHeight,
            firstControls: [...document.querySelectorAll('main a,main button,main input,main textarea')]
              .filter((e) => e.offsetWidth && e.getBoundingClientRect().bottom <= innerHeight)
              .map((e) => e.getAttribute('aria-label') || e.innerText),
            ...(location.hash === '#/home' && {
              resources: performance
                .getEntriesByType('resource')
                .map((r) => [new URL(r.name).pathname, r.decodedBodySize]),
            }),
          }))),
        })
      }
      await page.close()
    }
  }
  await writeFile(join(folder, 'shots.json'), JSON.stringify({ browser: browser.version(), shots }, null, 2))
} finally {
  await browser.close()
  await server.close()
}
