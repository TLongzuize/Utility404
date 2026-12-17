import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { launchBrowser } from './browser-engines.mjs'
import { startStatic } from './serve-static.mjs'

const output = resolve(process.argv[2] ?? 'release/audit-evidence/after')
const dist = process.argv[3] ? resolve(process.argv[3]) : fileURLToPath(new URL('../dist/', import.meta.url))
const viewports = [
  [320, 568],
  [360, 800],
  [390, 844],
  [412, 915],
  [768, 1024],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]
const routes = [
  'home',
  'tools',
  'category/pdf',
  'favorites',
  'recent',
  'tool/merge-pdf',
  'tool/json-formatter',
  'tool/image-resize',
  'workspace',
  'queue',
  'history',
  'workflows',
  'privacy',
  'settings',
]
const titles = [
  /Everything you need/,
  'All tools',
  'PDF Tools',
  'Favorites',
  'Recently used',
  'Merge PDF',
  'JSON Formatter',
  'Image Resizer',
  'Local Workspace',
  'Local Workspace',
  'Local Workspace',
  'Workflow Builder',
  'Privacy Center',
  'Settings',
]
await mkdir(output, { recursive: true })
const server = await startStatic({ root: dist })
let browser
try {
  browser = await launchBrowser(chromium)
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    colorScheme: 'light',
    serviceWorkers: 'block',
  })
  const observations = []
  const goto = async (route, title = titles[routes.indexOf(route)]) => {
    await page.goto(`${server.url}#/${route}`)
    await page.getByRole('heading', { level: 1, name: title }).waitFor()
    if (['workspace', 'queue', 'history'].includes(route))
      await page.locator(`.workspace-tabs a[aria-current="page"][href="#/${route}"]`).waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const shot = (name) => page.screenshot({ path: join(output, `${name}.png`), animations: 'disabled' })
  const measureLayout = () =>
    page.evaluate(() => {
      const visible = [
        ...document.querySelectorAll('main button, main select, main input:not([type=file]), main a'),
      ].filter((element) => element.getClientRects().length > 0)
      const cuts = visible
        .filter((element) => {
          const rect = element.getBoundingClientRect()
          return rect.left < -1 || rect.right > innerWidth + 1
        })
        .map((element) => element.getAttribute('aria-label') ?? element.textContent.trim())
      const bounds = (selector) => {
        const rect = document.querySelector(selector)?.getBoundingClientRect()
        return (
          rect && {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
            firstView: rect.y >= 0 && rect.bottom <= innerHeight,
          }
        )
      }
      return {
        windowWidth: innerWidth,
        pageWidth: document.documentElement.scrollWidth,
        cuts,
        ...(location.hash.endsWith('/home') && {
          search: bounds('.home-discovery input'),
          tasks: bounds('.home-task-links'),
        }),
      }
    })
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height })
    for (const route of routes) {
      await goto(route)
      observations.push({ width, height, route, locale: 'en', theme: 'light', ...(await measureLayout()) })
      if ([320, 390, 1440].includes(width) && ['home', 'tool/merge-pdf', 'workflows'].includes(route))
        await shot(`${width}-${route.replaceAll('/', '-')}`)
    }
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await goto('home')
  await page.getByRole('button', { name: 'Search all tools' }).click()
  await page.getByRole('combobox').fill('pdf')
  await shot('390-search')
  await page.keyboard.press('Escape')

  await goto('workflows')
  await page.getByRole('button', { name: 'Resize images and make a PDF', exact: true }).click()
  await shot('390-workflow-preset-top')
  await goto('tool/image-resize')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles([
    {
      name: 'first.png',
      mimeType: 'image/png',
      buffer: await readFile(new URL('../tests/fixtures/audit-red-alpha.png', import.meta.url)),
    },
    { name: 'damaged.png', mimeType: 'image/png', buffer: Buffer.from('synthetic invalid image') },
    {
      name: 'last.webp',
      mimeType: 'image/webp',
      buffer: await readFile(new URL('../tests/fixtures/audit-green.webp', import.meta.url)),
    },
  ])
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  const review = page.getByRole('region', { name: 'Tool output' })
  await review.getByText('Batch review: 2 succeeded · 1 failed').waitFor()
  await review.screenshot({ path: join(output, '390-batch-review.png'), animations: 'disabled' })

  await goto('settings')
  await page.getByLabel('Language', { exact: true }).selectOption('vi')
  await page.getByRole('heading', { name: 'Cài đặt', exact: true }).waitFor()
  const localizedRoutes = [
    ['home', 'home', /Mọi thứ bạn cần/],
    ['tool/merge-pdf', 'merge', 'Gộp PDF'],
    ['workflows', 'workflow', 'Trình tạo quy trình'],
    ['workspace', 'workspace', 'Không gian tệp cục bộ'],
    ['privacy', 'privacy', 'Trung tâm quyền riêng tư'],
  ]
  for (const [route, name, heading] of localizedRoutes) {
    await goto(route, heading)
    await shot(`390-vi-${name}`)
  }
  await goto('settings', 'Cài đặt')
  await page.getByLabel('Chủ đề màu', { exact: true }).selectOption('dark')
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark')
  for (const [width, height] of viewports.filter(([width]) => [320, 390, 768, 1440].includes(width))) {
    await page.setViewportSize({ width, height })
    for (const [route, name, heading] of localizedRoutes) {
      await goto(route, heading)
      observations.push({ width, height, route, locale: 'vi', theme: 'dark', ...(await measureLayout()) })
      if (width === 390) await shot(`390-vi-dark-${name}`)
    }
  }
  await writeFile(
    join(output, 'layout.json'),
    JSON.stringify({ browser: browser.version(), observations }, null, 2) + '\n',
  )
  const failures = observations.filter(
    (item) =>
      item.cuts.length > 0 ||
      item.pageWidth > item.windowWidth ||
      (item.route === 'home' && (!item.search?.firstView || !item.tasks?.firstView)),
  )
  assert.deepEqual(failures, [])
  console.log(
    `Verified ${observations.length} layouts across ${viewports.length} viewports. Screenshots and measurements are in ${output}.`,
  )
} finally {
  if (browser) await browser.close()
  await server.close()
}
