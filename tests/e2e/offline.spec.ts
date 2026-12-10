import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

const mime: Record<string, string> = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
}

test('installs the shell and PDF pack, processes offline, and clears tool caches', async ({ page, context }) => {
  await page.goto('/#/privacy')
  await expect(page.getByText(/foundation tools are ready offline/)).toBeVisible({ timeout: 15_000 })
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByRole('link', { name: 'For offline use, install PDF offline pack.' })).toBeVisible()
  await page.goto('/#/privacy')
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
  await page.goto('/#/privacy')
  await page.getByRole('button', { name: 'Clear tool caches' }).click()
  await expect(page.getByRole('button', { name: 'Install PDF pack' })).toBeEnabled()
  await page.goto('/#/tool/preview-pdf')
  await expect(page.getByRole('link', { name: 'For offline use, install PDF offline pack.' })).toBeVisible()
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
    await page.goto(`http://127.0.0.1:${address.port}/utility404/#/privacy`)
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
      if (await check.isVisible()) await check.evaluate(button => {
        if (button.textContent?.trim() === 'Check for updates') (button as HTMLButtonElement).click()
      }).catch(() => {})
      await expect(activate).toBeVisible({ timeout: 15_000 })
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
