import { expect, test } from '@playwright/test'

test('manifest icons, responsive shell and workflow navigation are deployable', async ({ page, request }) => {
  const manifest = await request.get('/app.webmanifest')
  expect(manifest.ok()).toBe(true)
  const config = await manifest.json()
  expect(config.version).toBe('2.0.0')
  expect(config.id).toBe('./')
  expect(config.display).toBe('standalone')
  expect(config.scope).toBe('./')
  for (const icon of config.icons) {
    const files = await request.get('/' + icon.src.slice(2))
    expect(files.ok()).toBe(true)
    const payload = await files.body()
    const [width, height] = icon.sizes.split('x').map(Number)
    expect(payload.readUInt32BE(16)).toBe(width)
    expect(payload.readUInt32BE(20)).toBe(height)
  }
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Everything you need/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.goto('/#/workflows')
    await page.getByRole('button', { name: 'Resize images and make a PDF', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('app and tool versions remain independent on desktop and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/settings')
  await expect(page.locator('main .app-version')).toHaveText('Utility404 v2.0.0 · EVOLUTION')
  await page.goto('/#/tool/video-frame')
  await expect(page.locator('.sidebar .version')).toHaveText('v2.0.0')
  await page.getByText('About this tool', { exact: true }).click()
  await expect(page.locator('.tool-details')).toContainText('1.0.3 · stable')
  for (const [id, version] of [
    ['pdf-fill-form', '1.0.1'],
    ['pdf-to-text', '1.0.3'],
    ['video-metadata', '1.0.0'],
    ['video-thumbnails', '1.0.3'],
    ['zip-extract', '1.1.0'],
    ['image-ocr', '1.2.0'],
    ['pdf-ocr', '1.2.0'],
  ]) {
    await page.goto('/#/tool/' + id)
    await page.getByText('About this tool', { exact: true }).click()
    await expect(page.locator('.tool-details')).toContainText(version + ' · stable')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.getByRole('dialog', { name: 'Navigation' }).locator('.version')).toHaveText('v2.0.0')
})
