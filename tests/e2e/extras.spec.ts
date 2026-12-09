import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { png } from './fixtures'

test('creates a scannable QR PNG and reads exact UTF-8 text', async ({ page }) => {
  await page.goto('/#/tool/qr-generator')
  await page.getByLabel('QR content').fill('Utility404 — tiếng Việt')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download qr-code.png' }).click()
  const file = await readFile((await (await pending).path())!)
  expect(file.subarray(0, 8)).toEqual(png.subarray(0, 8))
  await page.goto('/#/tool/qr-reader')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name: 'qr-code.png', mimeType: 'image/png', buffer: file })
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Utility404 — tiếng Việt')
})

test('Markdown renders content locally and excludes network-capable elements', async ({ page }) => {
  const external: string[] = []
  page.context().on('request', request => {
    if (new URL(request.url()).origin !== 'http://127.0.0.1:4173') external.push(request.url())
  })
  await page.goto('/#/tool/markdown-preview')
  await page.getByLabel('Markdown source').fill('# Local notes\n\n![Demo](https://example.invalid/pixel.png)\n\n[Link](https://example.invalid/)\n\n**A safe preview**')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const preview = page.getByLabel('Markdown preview')
  await expect(preview.getByRole('heading', { name: 'Local notes' })).toBeVisible()
  await expect(preview.getByText('A safe preview')).toBeVisible()
  await expect(preview.locator('a,img')).toHaveCount(0)
  expect(external).toEqual([])
})

test('JSON tree expands with keyboard access and preserves exact numeric data', async ({ page }) => {
  await page.goto('/#/tool/json-tree')
  await page.getByLabel('JSON input').fill('{"object":{"size":9007199254740993}}')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const object = page.getByRole('button', { name: /object/ })
  await object.focus()
  await object.press('Enter')
  await expect(page.getByText('9007199254740993', { exact: true })).toBeVisible()
})
