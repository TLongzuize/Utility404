import { expect, test } from '@playwright/test'

test('manifest icons, responsive shell and workflow navigation are deployable', async ({ page, request }) => {
  const manifest = await request.get('/app.webmanifest')
  expect(manifest.ok()).toBe(true)
  const config = await manifest.json()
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
