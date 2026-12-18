import { fillField } from './input'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

const mime: Record<string, string> = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
}

test('blocked worker access keeps the shell usable and retry recovers without a reload', async ({ page }) => {
  const errors: string[] = []
  await page.setViewportSize({ width: 320, height: 844 })
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      get() {
        throw new DOMException('Storage denied', 'SecurityError')
      },
    })
  })
  await page.goto('/#/settings?section=offline')
  await expect(page.getByText(/This browser blocked offline storage/)).toBeVisible()
  const summary = page.locator('#offline-controls')
  await expect(summary).toBeFocused()
  await expect(summary).toBeInViewport({ ratio: 1 })
  // Centering the summary can leave just a sliver of the previous checkbox
  // under the sticky mobile header. Align to the top or the end of the page.
  await expect
    .poll(() =>
      summary.evaluate((element) => {
        const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
        const margin = parseFloat(getComputedStyle(element).scrollMarginTop)
        return (
          element.getBoundingClientRect().top <= top + margin + 2 ||
          scrollY + innerHeight >= document.documentElement.scrollHeight - 2
        )
      }),
    )
    .toBe(true)
  await page.goto('/#/tool/json-formatter')
  await fillField(page.getByLabel('JSON input'), '{"online":true}')
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('{\n  "online": true\n}')
  await page.goto('/#/settings?section=offline')
  await page.getByLabel('Language', { exact: true }).selectOption('vi')
  await expect(page.getByText(/Trình duyệt đã chặn bộ nhớ ngoại tuyến/)).toBeVisible()
  await page.evaluate(() => Reflect.deleteProperty(navigator, 'serviceWorker'))
  await page.getByRole('button', { name: 'Thử lại thiết lập ngoại tuyến' }).click()
  await expect(page.getByText(/Giao diện và công cụ cơ bản đã sẵn sàng/)).toBeVisible({ timeout: 15_000 })
  expect(errors).toEqual([])
})

test('failed and stalled registrations allow retry, and a late failure cannot replace a successful attempt', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const workers = navigator.serviceWorker
    const register = workers.register.bind(workers)
    let attempts = 0
    workers.register = (...args) => {
      attempts++
      if (attempts === 1) return Promise.reject(new TypeError('Unavailable'))
      if (attempts === 2)
        return new Promise((_, reject) => {
          window.addEventListener('finish-old-attempt', () => reject(new TypeError('Late failure')), {
            once: true,
          })
        })
      return register(...args)
    }
  })
  await page.goto('/#/settings?section=offline')
  const retry = page.getByRole('button', { name: 'Retry offline setup' })
  await expect(page.getByText(/Offline setup failed/)).toBeVisible()
  await retry.click()
  await expect(page.getByText('Preparing offline access…')).toBeVisible()
  await expect(page.getByText(/Offline setup is taking longer/)).toBeVisible({ timeout: 17_000 })
  await retry.click()
  await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 15_000 })
  await page.evaluate(() => window.dispatchEvent(new Event('finish-old-attempt')))
  await expect(retry).toHaveCount(0)
  await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible()
})

test('a failed installation, a missing cached asset and temporary server errors recover on a project path', async ({
  page,
}) => {
  let badArtwork = true
  let status = 200
  const server = createServer(async (request, response) => {
    const route = /^\/project\/([\w./-]*)$/.exec(request.url ?? '')?.[1]
    if (route === undefined || route.includes('..')) {
      response.writeHead(404).end()
      return
    }
    if (!route && status !== 200) {
      response.writeHead(status).end('Unavailable')
      return
    }
    if (badArtwork && route === 'assets/studio-night.png') {
      response
        .writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' })
        .end('<p>Unavailable</p>')
      return
    }
    const file = route || 'index.html'
    try {
      const body = await readFile(join('dist', file))
      response
        .writeHead(200, {
          'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
          'Cache-Control': 'no-store',
        })
        .end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing server port')
    const app = `http://127.0.0.1:${address.port}/project/`
    await page.goto(app + '#/settings?section=offline')
    const retry = page.getByRole('button', { name: 'Retry offline setup' })
    await expect(retry).toBeVisible({ timeout: 15_000 })
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(false)
    badArtwork = false
    await retry.click()
    await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 15_000 })
    const removed = await page.evaluate(async () => {
      const key = (await caches.keys()).find((name) => name.endsWith(':app'))
      return key && (await caches.open(key)).delete('./assets/studio-night.png')
    })
    expect(removed).toBe(true)
    await page.reload()
    await retry.click({ timeout: 12_000 })
    await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible()
    expect(
      await page.evaluate(async () =>
        (await caches.match('./assets/studio-night.png'))?.headers.get('content-type'),
      ),
    ).toBe('image/png')
    status = 503
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
    status = 401
    const denied = await page.reload()
    expect(denied?.status()).toBe(401)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})

test('opening Merge PDF prepares it without downloading optional packs or saving inputs', async ({
  page,
  context,
}) => {
  await page.goto('/#/tool/merge-pdf')
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible({ timeout: 15_000 })
  const paths = await page.evaluate(async () => {
    const keys = await caches.keys()
    const urls = await Promise.all(
      keys.map(async (key) => (await (await caches.open(key)).keys()).map((req) => req.url)),
    )
    return { keys, urls: urls.flat() }
  })
  expect(paths.keys.some((key) => key.includes(':pack:'))).toBe(false)
  expect(paths.urls.some((url) => /pdf-assets|pdf-render-|pdf[.]worker|pdf-watermark-font/.test(url))).toBe(
    false,
  )
  // Aspect Ratio is listed under Design but executes in the calculator engine.
  await page.goto('/#/tool/aspect-ratio')
  await expect(page.getByRole('heading', { name: 'Aspect Ratio Calculator' })).toBeVisible()
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByLabel('Result text')).toHaveValue(/16:9/)
  await page.goto('/#/tool/merge-pdf')
  await page.reload()
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  const inputs = await Promise.all(
    [140, 220].map(async (width) => {
      const pdf = await PDFDocument.create()
      pdf.addPage([width, 100])
      return {
        name: 'private-' + width + '.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(await pdf.save()),
      }
    }),
  )
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(inputs)
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download merged.pdf' }).click(),
  ])
  const pdf = await PDFDocument.load(await readFile((await download.path())!))
  expect(pdf.getPages().map((item) => item.getWidth())).toEqual([140, 220])
  const after = await page.evaluate(async () =>
    (
      await Promise.all(
        (await caches.keys()).map(async (key) =>
          (await (await caches.open(key)).keys()).map((req) => req.url),
        ),
      )
    ).flat(),
  )
  // Mean is a shared calculator dependency. No inputs or optional packs belong here.
  expect(
    after
      .filter((url) => !paths.urls.includes(url))
      .every((url) => /\/assets\/(calculators|extras|mean)-[\w-]+[.]js$/.test(url)),
  ).toBe(true)
  expect(after).toEqual(expect.arrayContaining(paths.urls))
})

test('installs the shell and PDF pack, processes offline, and clears tool caches', async ({
  page,
  context,
}) => {
  // Cache the whole PDF pack before testing offline reload, render and cleanup.
  test.setTimeout(70_000)
  await page.goto('/#/privacy')
  await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 15_000 })
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByText('Runs on this device')).toBeVisible()
  await expect(page.locator('.tool-readiness a')).toHaveCount(0)
  await page.goto('/#/settings')
  await expect(page.getByRole('button', { name: 'Install PDF pack' })).toBeHidden()
  const advanced = page.locator('#offline-controls')
  await expect(advanced).toContainText('Advanced settings')
  await advanced.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('details.advanced-settings')).toHaveAttribute('open', '')
  await page.getByRole('button', { name: 'Install PDF pack' }).click()
  await expect(page.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 40_000 })
  // Wait for page control as well as the completed pack. Avoid racing a
  // same-document hash navigation with a top-level offline reload on BiDi.
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.goto('/#/tool/json-formatter')
  await expect(page.getByLabel('JSON input')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  await fillField(page.getByLabel('JSON input'), '{"offline":true}')
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('{\n  "offline": true\n}')
  const pdf = await PDFDocument.create()
  const sample = pdf.addPage([160, 90])
  sample.drawText('Offline PDF', {
    font: await pdf.embedFont(StandardFonts.Helvetica),
    size: 12,
    x: 15,
    y: 40,
  })
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({
    name: 'offline.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await pdf.save()),
  })
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByAltText('Preview of offline-page-1.png')).toBeVisible({ timeout: 9_000 })
  await context.setOffline(false)
  await page.goto('/#/settings?section=offline')
  await page.getByRole('button', { name: 'Clear tool caches' }).click()
  await expect(page.getByRole('button', { name: 'Install PDF pack' })).toBeEnabled()
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByText('Runs on this device')).toBeVisible()
  await expect(page.getByText('Ready offline', { exact: true })).toHaveCount(0)
})

test('serves a project subdirectory and activates an available worker update on request', async ({
  page,
}) => {
  test.setTimeout(70_000)
  let revision = 0
  let interrupt = true
  const server = createServer(async (request, response) => {
    const matched = /^\/utility404\/(.*)$/.exec(new URL(request.url ?? '/', 'http://localhost').pathname)
    const route = matched?.[1] || 'index.html'
    if (!matched || route.includes('..')) {
      response.writeHead(404).end()
      return
    }
    try {
      if (interrupt && route.startsWith('pdf-assets/')) {
        response.writeHead(503).end()
        return
      }
      let data = await readFile(new URL(`../../dist/${route}`, import.meta.url))
      if (route === 'sw.js' && revision)
        data = Buffer.from(
          data
            .toString('utf8')
            .replace(/"identifier":"[a-f0-9]+"/, `"identifier":"updated-fixture-${revision}"`),
        )
      response
        .writeHead(200, {
          'Content-Type': mime[extname(route)] ?? 'application/octet-stream',
          'Cache-Control': 'no-store',
        })
        .end(data)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing fixture server port')
    await page.goto(`http://127.0.0.1:${address.port}/utility404/#/settings?section=offline`)
    await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 12_000 })
    const pack = page.getByRole('button', { name: 'Install PDF pack' })
    await pack.click()
    await expect(page.getByRole('alert')).toContainText('Could not install the offline pack')
    expect((await page.evaluate(() => caches.keys())).some((key) => key.endsWith(':pack:pdf'))).toBe(false)
    interrupt = false
    await pack.click()
    await expect(page.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20_000 })
    const check = page.getByRole('button', { name: 'Check for updates' })
    const activate = page.getByRole('button', { name: 'Reload to update' })
    for (const update of [1, 2]) {
      const previous = await page.evaluate(() => caches.keys())
      revision = update
      await expect(check.or(activate)).toBeVisible()
      if (update === 1) await page.evaluate(() => window.dispatchEvent(new Event('online')))
      else if (await check.isVisible())
        await check
          .evaluate((button) => {
            if (button.textContent?.trim() === 'Check for updates') (button as HTMLButtonElement).click()
          })
          .catch(() => {})
      await expect(activate).toBeVisible({ timeout: 15_000 })
      await expect(page.locator('.update-banner')).toHaveCount(0)
      // The worker must still activate when controllerchange is not delivered.
      if (update === 1)
        await page.evaluate(() => {
          navigator.serviceWorker.addEventListener(
            'controllerchange',
            (event) => event.stopImmediatePropagation(),
            { capture: true },
          )
        })
      await Promise.all([
        page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() }),
        activate.click(),
      ])
      await page.waitForLoadState('domcontentloaded')
      await expect
        .poll(() => page.evaluate(() => caches.keys()), { timeout: 15_000 })
        .toEqual(expect.arrayContaining([expect.stringContaining(`updated-fixture-${update}:app`)]))
      await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible()
      await expect
        .poll(async () => {
          const current = await page.evaluate(() => caches.keys())
          return current.some((cache) => previous.includes(cache))
        })
        .toBe(false)
    }
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})

// Point to extracted, verified packages to replay a real release transition.
const baseline = process.env.UTILITY404_UPGRADE_FROM ?? process.env.UTILITY404_R2_SITE
if (baseline)
  test('Packed PWA upgrade preserves saved workflows and offline processing', async ({
    page,
    context,
  }, info) => {
    test.setTimeout(90_000)
    const candidate = process.env.UTILITY404_UPGRADE_TO ?? process.env.UTILITY404_R3_SITE ?? 'dist'
    const build = async (directory: string) => {
      const source = await readFile(join(directory, 'sw.js'), 'utf8')
      const identifier = /"identifier":"([a-f0-9]+)"/.exec(source)?.[1]
      if (!identifier) throw new Error(`Missing build identifier in ${directory}`)
      return identifier
    }
    const fromEvolution = process.env.UTILITY404_UPGRADE_EXTENSIONS === '1'
    const before = await build(baseline)
    const after = await build(candidate)
    expect(after).not.toBe(before)
    let site = baseline
    const server = createServer(async (request, response) => {
      const member = /^\/utility404\/([a-zA-Z0-9_./-]*)$/.exec(
        new URL(request.url ?? '/', 'http://localhost').pathname,
      )?.[1]
      if (member === undefined || member.split('/').includes('..')) {
        response.writeHead(404).end()
        return
      }
      const route = member || 'index.html'
      try {
        const data = await readFile(join(site, route))
        response
          .writeHead(200, {
            'Content-Type': mime[extname(route)] ?? 'application/octet-stream',
            'Cache-Control': 'no-store',
          })
          .end(data)
      } catch {
        response.writeHead(404).end()
      }
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing upgrade fixture server port')
      const origin = `http://127.0.0.1:${address.port}`
      const app = `${origin}/utility404/`
      const external: string[] = []
      context.on('request', (request) => {
        if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin)
          external.push(request.url())
      })
      const privacy = await context.newPage()
      const definition = {
        type: 'utility404-workflow',
        version: 1,
        name: 'Saved before upgrade',
        steps: [{ tool: 'json-formatter', options: {} }],
      }
      const saved = page.getByRole('button', { name: definition.name, exact: true })
      await page.goto(`${app}#/workflows`)
      await page.getByLabel('Import workflow file').setInputFiles({
        name: 'saved.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(definition)),
      })
      await expect(page.getByLabel('Workflow name')).toHaveValue(definition.name)
      await page.getByRole('button', { name: 'Save workflow locally' }).click()
      await expect(saved).toBeVisible()
      if (fromEvolution) {
        await privacy.goto(app + '#/extensions')
        await privacy
          .locator('article')
          .filter({ hasText: 'Clean list' })
          .getByText('Review permissions')
          .click()
        await privacy.getByText('Approve and install').click()
        await privacy.getByRole('button', { name: 'Disable', exact: true }).click()
        await expect(privacy.getByText('Enable text access')).toBeVisible()
      }
      const workspaceName = 'saved-before-upgrade.txt'
      const workspaceBytes = Buffer.from('Utility404 saved workspace bytes')
      await privacy.goto(`${app}#/workspace`)
      await privacy
        .getByLabel('Add files from device')
        .setInputFiles({ name: workspaceName, mimeType: 'text/plain', buffer: workspaceBytes })
      await privacy.getByRole('button', { name: 'Enable file saving' }).click()
      await privacy.getByRole('checkbox', { name: `Select ${workspaceName}` }).check()
      await privacy.getByRole('button', { name: 'Save selected locally' }).click()
      await expect(privacy.getByText(/Saved locally/)).toBeVisible()
      await privacy.goto(`${app}#/privacy`)
      await expect(privacy.getByText(/foundation tools are ready offline/)).toBeVisible()
      const advanced = privacy.getByRole('link', { name: 'Manage in Settings' })
      if (await advanced.isVisible()) await advanced.click()
      await privacy.getByRole('button', { name: 'Install PDF pack' }).click()
      await expect(privacy.getByText('Offline pack installed.', { exact: true })).toBeVisible({
        timeout: 20_000,
      })
      expect(await page.evaluate(() => caches.keys())).toEqual(
        expect.arrayContaining([
          expect.stringContaining(`${before}:app`),
          expect.stringContaining(`${before}:pack:pdf`),
        ]),
      )

      site = candidate
      const activate = privacy.getByRole('button', { name: 'Reload to update' })
      const check = privacy.getByRole('button', { name: 'Check for updates' })
      await expect(check.or(activate)).toBeVisible()
      if (await check.isVisible())
        await check
          .evaluate((button) => {
            if (button.textContent?.trim() === 'Check for updates') (button as HTMLButtonElement).click()
          })
          .catch(() => {})
      await expect(activate).toBeVisible({ timeout: 15_000 })
      // Seed the exact legacy preferences at the last old-build boundary.
      // Reloading the new app must interpret this state before writing it back.
      const preferences = {
        theme: 'dark',
        favorites: ['merge-pdf', 'json-formatter'],
        recent: ['video-frame', 'json-formatter'],
        rememberRecent: true,
        presets: { 'json-formatter': { indent: '4' } },
      }
      await privacy.evaluate((data) => {
        localStorage.setItem('utility404.settings', JSON.stringify(data))
        localStorage.setItem('utility404.language', 'vi')
      }, preferences)
      await Promise.all([
        privacy.waitForEvent('framenavigated', { predicate: (frame) => frame === privacy.mainFrame() }),
        activate.click(),
      ])
      await expect(privacy.locator('html')).toHaveAttribute('lang', 'vi')
      await expect(privacy.locator('html')).toHaveAttribute('data-theme', 'dark')
      expect(await privacy.evaluate(() => JSON.parse(localStorage.getItem('utility404.settings')!))).toEqual(
        preferences,
      )
      await privacy.locator('.locale-switch[title=English]').click()
      await expect(privacy.getByText(/foundation tools are ready offline/)).toBeVisible()
      await privacy.goto(`${app}#/privacy`)
      await expect(privacy.getByText(/Saved definitions \(1\)/)).toBeVisible()
      await expect
        .poll(async () => {
          const caches = await privacy.evaluate(() => window.caches.keys())
          return {
            active: caches.some((key) => key.includes(`${after}:app`)),
            oldCaches: caches.some((key) => key.includes(before)),
          }
        })
        .toEqual({ active: true, oldCaches: false })

      await context.setOffline(true)
      await page.reload()
      await saved.click()
      await fillField(page.getByLabel('Workflow input text'), '{"upgraded":true}')
      await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
      await expect(page.getByLabel('Workflow result text')).toHaveValue('{\n  "upgraded": true\n}')
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('utility404.workflows')!))).toEqual([
        definition,
      ])
      await page.goto(`${app}#/workspace`)
      await expect(page.getByText(workspaceName, { exact: true })).toBeVisible()
      const [workspaceDownload] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: `Download ${workspaceName}` }).click(),
      ])
      expect(await readFile((await workspaceDownload.path())!)).toEqual(workspaceBytes)

      if (fromEvolution) {
        await page.goto(app + '#/extensions')
        await expect(page.getByRole('button', { name: 'Open extension' })).toHaveCount(0)
        await page.getByText('Enable text access').click()
        await page.getByRole('button', { name: 'Open extension' }).click()
        await fillField(page.getByLabel('Input text'), 'b\na\na')
        await page.getByRole('button', { name: 'Run extension' }).click()
        await expect(page.getByLabel('Result text')).toHaveValue('a\nb')
      }
      await context.setOffline(false)
      await privacy.getByRole('link', { name: 'Manage in Settings' }).click()
      await privacy.getByRole('button', { name: 'Install PDF pack' }).click()
      await expect(privacy.getByText('Offline pack installed.', { exact: true })).toBeVisible({
        timeout: 20_000,
      })
      await context.setOffline(true)
      await page.goto(`${app}#/tool/preview-pdf`)
      await page.reload()
      await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
      const document = await PDFDocument.create()
      document.addPage([160, 90])
      await page.getByLabel('Choose files', { exact: true }).setInputFiles({
        name: 'upgrade.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from(await document.save()),
      })
      await page.getByRole('button', { name: 'Run tool', exact: true }).click()
      await expect(page.getByAltText('Preview of upgrade-page-1.png')).toBeVisible({ timeout: 9_000 })
      expect(external).toEqual([])
      await info.attach('upgrade-builds', {
        body: JSON.stringify({ before, after, definition, savedFile: workspaceName, external }),
        contentType: 'application/json',
      })
    } finally {
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
