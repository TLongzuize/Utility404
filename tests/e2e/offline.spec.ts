import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

const mime: Record<string, string> = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
}

test('opening Merge PDF prepares it without downloading optional packs or saving inputs', async ({ page, context }) => {
  await page.goto('/#/tool/merge-pdf')
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible({ timeout: 15_000 })
  const paths = await page.evaluate(async () => {
    const keys = await caches.keys()
    const urls = await Promise.all(keys.map(async key => (await (await caches.open(key)).keys()).map(req => req.url)))
    return { keys, urls: urls.flat() }
  })
  expect(paths.keys.some(key => key.includes(':pack:'))).toBe(false)
  expect(paths.urls.some(url => /pdf-assets|pdf-render-|pdf[.]worker|pdf-watermark-font/.test(url))).toBe(false)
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
  const inputs = await Promise.all([140, 220].map(async width => {
    const pdf = await PDFDocument.create()
    pdf.addPage([width, 100])
    return { name: 'private-' + width + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) }
  }))
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(inputs)
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: 'Download merged.pdf' }).click(),
  ])
  const pdf = await PDFDocument.load(await readFile((await download.path())!))
  expect(pdf.getPages().map(item => item.getWidth())).toEqual([140, 220])
  const after = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async key =>
    (await (await caches.open(key)).keys()).map(req => req.url)))).flat())
  expect(after.filter(url => !paths.urls.includes(url)).every(url => /\/assets\/(calculators|extras)-[\w-]+[.]js$/.test(url))).toBe(true)
  expect(after).toEqual(expect.arrayContaining(paths.urls))
})

test('installs the shell and PDF pack, processes offline, and clears tool caches', async ({ page, context }) => {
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
  await expect(page.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20_000 })
  await context.setOffline(true)
  await page.goto('/#/tool/json-formatter')
  await page.reload()
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  await page.getByLabel('JSON input').fill('{"offline":true}')
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('{\n  "offline": true\n}')
  const pdf = await PDFDocument.create()
  const sample = pdf.addPage([160, 90])
  sample.drawText('Offline PDF', { font: await pdf.embedFont(StandardFonts.Helvetica), size: 12, x: 15, y: 40 })
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name: 'offline.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) })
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

test('serves a project subdirectory and activates an available worker update on request', async ({ page }) => {
  test.setTimeout(70_000)
  let revision = 0
  let interrupt = true
  const server = createServer(async (request, response) => {
    const matched = /^\/utility404\/(.*)$/.exec(new URL(request.url ?? '/', 'http://localhost').pathname)
    const route = matched?.[1] || 'index.html'
    if (!matched || route.includes('..')) { response.writeHead(404).end(); return }
    try {
      if (interrupt && route.startsWith('pdf-assets/')) { response.writeHead(503).end(); return }
      let data = await readFile(new URL(`../../dist/${route}`, import.meta.url))
      if (route === 'sw.js' && revision) data = Buffer.from(data.toString('utf8').replace(/"identifier":"[a-f0-9]+"/, `"identifier":"updated-fixture-${revision}"`))
      response.writeHead(200, { 'Content-Type': mime[extname(route)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data)
    } catch { response.writeHead(404).end() }
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing fixture server port')
    await page.goto(`http://127.0.0.1:${address.port}/utility404/#/settings?section=offline`)
    await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 12_000 })
    const pack = page.getByRole('button', { name: 'Install PDF pack' })
    await pack.click()
    await expect(page.getByRole('alert')).toContainText('Could not install the offline pack')
    expect((await page.evaluate(() => caches.keys())).some(key => key.endsWith(':pack:pdf'))).toBe(false)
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
      else if (await check.isVisible()) await check.evaluate(button => {
        if (button.textContent?.trim() === 'Check for updates') (button as HTMLButtonElement).click()
      }).catch(() => {})
      await expect(activate).toBeVisible({ timeout: 15_000 })
      await expect(page.locator('.update-banner')).toHaveCount(0)
      // The worker must still activate when controllerchange is not delivered.
      if (update === 1) await page.evaluate(() => {
        navigator.serviceWorker.addEventListener('controllerchange', event => event.stopImmediatePropagation(), { capture: true })
      })
      await Promise.all([page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame() }), activate.click()])
      await page.waitForLoadState('domcontentloaded')
      await expect.poll(() => page.evaluate(() => caches.keys()), { timeout: 15_000 }).toEqual(expect.arrayContaining([expect.stringContaining(`updated-fixture-${update}:app`)]))
      await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible()
      await expect.poll(async () => {
        const current = await page.evaluate(() => caches.keys())
        return current.some(cache => previous.includes(cache))
      }).toBe(false)
    }
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())) }
})

// Point to extracted, verified packages to replay a real release transition.
const baseline = process.env.UTILITY404_UPGRADE_FROM ?? process.env.UTILITY404_R2_SITE
if (baseline) test('Packed PWA upgrade preserves saved workflows and offline processing', async ({ page, context }, info) => {
  test.setTimeout(90_000)
  const candidate = process.env.UTILITY404_UPGRADE_TO ?? process.env.UTILITY404_R3_SITE ?? 'dist'
  const build = async (directory: string) => {
    const source = await readFile(join(directory, 'sw.js'), 'utf8')
    const identifier = /"identifier":"([a-f0-9]+)"/.exec(source)?.[1]
    if (!identifier) throw new Error(`Missing build identifier in ${directory}`)
    return identifier
  }
  const before = await build(baseline)
  const after = await build(candidate)
  expect(after).not.toBe(before)
  let site = baseline
  const server = createServer(async (request, response) => {
    const member = /^\/utility404\/([a-zA-Z0-9_./-]*)$/.exec(new URL(request.url ?? '/', 'http://localhost').pathname)?.[1]
    if (member === undefined || member.split('/').includes('..')) { response.writeHead(404).end(); return }
    const route = member || 'index.html'
    try {
      const data = await readFile(join(site, route))
      response.writeHead(200, { 'Content-Type': mime[extname(route)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(data)
    } catch { response.writeHead(404).end() }
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing upgrade fixture server port')
    const origin = `http://127.0.0.1:${address.port}`
    const app = `${origin}/utility404/`
    const external: string[] = []
    context.on('request', request => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) external.push(request.url())
    })
    const privacy = await context.newPage()
    const definition = {
      type: 'utility404-workflow', version: 1, name: 'Saved before upgrade',
      steps: [{ tool: 'json-formatter', options: {} }],
    }
    const saved = page.getByRole('button', { name: definition.name, exact: true })
    await page.goto(`${app}#/workflows`)
    await page.getByLabel('Import workflow file').setInputFiles({
      name: 'saved.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(definition)),
    })
    await expect(page.getByLabel('Workflow name')).toHaveValue(definition.name)
    await page.getByRole('button', { name: 'Save workflow locally' }).click()
    await expect(saved).toBeVisible()
    const workspaceName = 'saved-before-upgrade.txt'
    const workspaceBytes = Buffer.from('Utility404 saved workspace bytes')
    await privacy.goto(`${app}#/workspace`)
    await privacy.getByLabel('Add files from device').setInputFiles({ name: workspaceName, mimeType: 'text/plain', buffer: workspaceBytes })
    await privacy.getByRole('button', { name: 'Enable file saving' }).click()
    await privacy.getByRole('checkbox', { name: `Select ${workspaceName}` }).check()
    await privacy.getByRole('button', { name: 'Save selected locally' }).click()
    await expect(privacy.getByText(/Saved locally/)).toBeVisible()
    await privacy.goto(`${app}#/privacy`)
    await expect(privacy.getByText(/foundation tools are ready offline/)).toBeVisible()
    await privacy.getByRole('button', { name: 'Install PDF pack' }).click()
    await expect(privacy.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20_000 })
    expect(await page.evaluate(() => caches.keys())).toEqual(expect.arrayContaining([
      expect.stringContaining(`${before}:app`), expect.stringContaining(`${before}:pack:pdf`),
    ]))

    site = candidate
    const activate = privacy.getByRole('button', { name: 'Reload to update' })
    const check = privacy.getByRole('button', { name: 'Check for updates' })
    await expect(check.or(activate)).toBeVisible()
    if (await check.isVisible()) await check.evaluate(button => {
      if (button.textContent?.trim() === 'Check for updates') (button as HTMLButtonElement).click()
    }).catch(() => {})
    await expect(activate).toBeVisible({ timeout: 15_000 })
    await Promise.all([privacy.waitForEvent('framenavigated', { predicate: frame => frame === privacy.mainFrame() }), activate.click()])
    await expect(privacy.getByText(/foundation tools are ready offline/)).toBeVisible()
    await expect(privacy.getByText(/Saved definitions \(1\)/)).toBeVisible()
    await expect.poll(async () => {
      const caches = await privacy.evaluate(() => window.caches.keys())
      return { active: caches.some(key => key.includes(`${after}:app`)), oldCaches: caches.some(key => key.includes(before)) }
    }).toEqual({ active: true, oldCaches: false })

    await context.setOffline(true)
    await page.reload()
    await saved.click()
    await page.getByLabel('Workflow input text').fill('{"upgraded":true}')
    await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
    await expect(page.getByLabel('Workflow result text')).toHaveValue('{\n  "upgraded": true\n}')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('utility404.workflows')!))).toEqual([definition])
    await page.goto(`${app}#/workspace`)
    await expect(page.getByText(workspaceName, { exact: true })).toBeVisible()
    const [workspaceDownload] = await Promise.all([
      page.waitForEvent('download'), page.getByRole('button', { name: `Download ${workspaceName}` }).click(),
    ])
    expect(await readFile((await workspaceDownload.path())!)).toEqual(workspaceBytes)

    await context.setOffline(false)
    await privacy.getByRole('link', { name: 'Manage in Settings' }).click()
    await privacy.getByRole('button', { name: 'Install PDF pack' }).click()
    await expect(privacy.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20_000 })
    await context.setOffline(true)
    await page.goto(`${app}#/tool/preview-pdf`)
    await page.reload()
    await expect(page.getByText('Ready offline', { exact: true })).toBeVisible()
    const document = await PDFDocument.create()
    document.addPage([160, 90])
    await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name: 'upgrade.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await document.save()) })
    await page.getByRole('button', { name: 'Run tool', exact: true }).click()
    await expect(page.getByAltText('Preview of upgrade-page-1.png')).toBeVisible({ timeout: 9_000 })
    expect(external).toEqual([])
    await info.attach('upgrade-builds', { body: JSON.stringify({ before, after, definition, savedFile: workspaceName, external }), contentType: 'application/json' })
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())) }
})
