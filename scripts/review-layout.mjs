import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { launchBrowser } from './browser-engines.mjs'
import { AxeBuilder } from '@axe-core/playwright'
import { startStatic } from './serve-static.mjs'

const output = resolve(process.argv[2] ?? 'release/studio-review/layout-plus')
const sizes = [
  [280, 640],
  [320, 568],
  [360, 740],
  [360, 800],
  [384, 853],
  [412, 915],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
  [512, 802],
  [600, 960],
  [601, 860],
  [667, 320],
  [701, 520],
  [760, 1024],
  [768, 1024],
  [844, 390],
  [920, 720],
  [921, 720],
  [1024, 768],
  [1141, 760],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
]
const routes = [
  'home',
  'tools',
  'category/pdf',
  'tool/merge-pdf',
  'tool/image-resize',
  'tool/json-formatter',
  'tool/password-generator',
  'tool/data-storage',
  'tool/video-frame',
  'extensions',
  'tool/image-ocr',
  'workflows',
  'workspace',
  'queue',
  'history',
  'privacy',
  'settings',
]
const extra = [
  { name: 'text200', width: 320, height: 700 },
  { name: 'text200', width: 1280, height: 800 },
  { name: 'forced', width: 390, height: 844 },
  { name: 'safe', width: 390, height: 844 },
  { name: 'safe', width: 844, height: 390 },
  { name: 'low', width: 360, height: 280 },
]
const layouts = [],
  axes = []
await mkdir(output, { recursive: true })
const server = await startStatic({ root: resolve('dist') })
const browser = await launchBrowser(chromium)

async function visit(page, route) {
  await page.goto(server.url + '#/' + route)
  await page.locator('main h1').waitFor()
  if (['workspace', 'queue', 'history'].includes(route))
    await page.locator('.workspace-tabs [aria-current][href="#/' + route + '"]').waitFor()
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await document.fonts.ready
  })
}

async function measure(page, route, width, height, locale, mode) {
  await visit(page, route)
  // A line break alone can still let Vietnamese tone marks touch.
  if (route === 'home' && locale === 'vi') {
    const gap = await page.locator('#home-title').evaluate((heading) => {
      const first = document.createRange()
      first.selectNodeContents(heading.firstChild)
      return heading.querySelector('em').getBoundingClientRect().top - first.getBoundingClientRect().bottom
    })
    assert.ok(gap >= 0, `Overlapping Vietnamese heading lines at ${width}px in ${mode}`)
  }
  const data = await page.evaluate(() => {
    const cuts = [],
      clipped = []
    const visible = document.querySelectorAll(
      '.topbar button,.topbar a,main :is(a,button,input:not([type=file]),textarea,select,h1,h2,h3,p,summary),.sidebar .nav-link',
    )
    for (const node of visible) {
      const rect = node.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const name = node.getAttribute('aria-label') || node.textContent.slice(0, 40) || node.tagName
      if (rect.x < -1 || rect.right > innerWidth + 1) cuts.push(name)
      if (
        node.matches('a,button,h1,h2,h3,p,summary') &&
        node.scrollWidth > node.clientWidth + 2 &&
        node.clientWidth > 0
      )
        clipped.push(name)
    }
    return { pageWidth: document.documentElement.scrollWidth, cuts, clipped }
  })
  layouts.push({ route, width, height, locale, mode, ...data })
  if (
    ['home', 'workflows'].includes(route) &&
    (mode !== 'normal' || [280, 320, 768, 1024, 2560].includes(width))
  )
    await page.screenshot({ path: join(output, [width, locale, mode, route].join('-') + '.png') })
}
try {
  for (const [locale, colorScheme] of [
    ['en', 'light'],
    ['vi', 'dark'],
  ]) {
    const context = await browser.newContext({
      locale,
      colorScheme,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      bypassCSP: true,
    })
    const page = await context.newPage()
    await page.addInitScript((lang) => localStorage.setItem('utility404.language', lang), locale)
    await visit(page, 'home')
    if (locale === 'vi') await page.getByRole('heading', { name: /Mọi thứ/ }).waitFor()
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      for (const route of routes) await measure(page, route, width, height, locale, 'normal')
    }
    for (const { name, width, height } of extra) {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ forcedColors: name === 'forced' ? 'active' : 'none' })
      await page.evaluate(
        ({ name, width }) => {
          document.documentElement.style.cssText =
            name === 'text200'
              ? 'font-size:200%'
              : name === 'safe'
                ? width > 500
                  ? '--safe-right:44px;--safe-left:44px;--safe-bottom:21px'
                  : '--safe-top:47px;--safe-bottom:34px'
                : ''
        },
        { name, width },
      )
      for (const route of routes) await measure(page, route, width, height, locale, name)
    }
    await context.close()
  }
  await writeFile(
    join(output, 'matrix.json'),
    JSON.stringify({ browser: browser.version(), layouts }, null, 2),
  )
  for (const [locale, colorScheme, width] of [
    ['en', 'light', 1440],
    ['vi', 'dark', 390],
    ['en', 'dark', 320],
    ['vi', 'light', 1024],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      locale,
      colorScheme,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    await page.addInitScript((lang) => localStorage.setItem('utility404.language', lang), locale)
    for (const route of [
      'home',
      'category/pdf',
      'tool/image-resize',
      'tool/json-formatter',
      'extensions',
      'tool/image-ocr',
      'workflows',
      'workspace',
      'privacy',
      'settings',
    ]) {
      await visit(page, route)
      if (locale === 'vi') await page.locator('html[lang=vi] .locale-switch[title=English]').waitFor()
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      axes.push({
        locale,
        colorScheme,
        width,
        route,
        passes: audit.passes.length,
        manual: audit.incomplete.map((x) => x.id),
        violations: audit.violations,
      })
    }
    await context.close()
  }
  await writeFile(join(output, 'axe.json'), JSON.stringify(axes, null, 2))
  const failures = layouts.filter((x) => x.pageWidth > x.width || x.cuts.length || x.clipped.length)
  const violations = axes.filter((x) => x.violations.length)
  console.log(
    layouts.length,
    'layouts,',
    failures.length,
    'failed;',
    axes.length,
    'axe scans,',
    violations.length,
    'failed',
  )
  assert.equal(failures.length + violations.length, 0)
} finally {
  await browser.close()
  await server.close()
}
