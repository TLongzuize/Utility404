import { origin as e2eOrigin } from './origin'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
test.use({ serviceWorkers: 'allow' })
const sample = 'The quick brown fox jumps over the lazy dog'
test('OCR reads a Vietnamese image offline with no external requests', async ({ page, context }) => {
  test.setTimeout(60000)
  const external: string[] = []
  context.on('request', (r) => {
    if (r.url().startsWith('http') && (!r.url().startsWith(e2eOrigin + '/') || r.method() !== 'GET'))
      external.push(r.method())
  })
  await page.goto('/#/settings?section=offline')
  await page.getByRole('button', { name: 'Install Vietnamese OCR' }).click()
  await expect(page.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20000 })
  await context.setOffline(true)
  await page.goto('/#/tool/image-ocr')
  await page.reload()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles('tests/fixtures/ocr-vie.png')
  await page.getByLabel('Recognition language').selectOption('vie')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Nguyễn Đức học tiếng Việt ở Hà Nội', {
    timeout: 25000,
  })
  expect(external).toEqual([])
})
test('printed PDF OCR handles cancellation, page selection and real downloads', async ({ page }) => {
  test.setTimeout(60000)
  const doc = await PDFDocument.create()
  for (const lang of ['vie', 'eng']) {
    const img = await doc.embedPng(await readFile('tests/fixtures/ocr-' + lang + '.png'))
    doc.addPage([740, 82.5]).drawImage(img, { x: 0, y: 0, width: 740, height: 82.5 })
  }
  await page.goto('/#/tool/pdf-ocr')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) })
  await page.getByRole('button', { name: 'Run tool' }).click()
  await page.getByRole('button', { name: 'Cancel processing' }).click()
  await page.getByLabel('Pages', { exact: true }).fill('2')
  await page.getByRole('button', { name: /Run tool|Retry tool/ }).click()
  await expect(page.getByLabel('Result text')).toHaveValue(sample, { timeout: 25000 })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.text-download button').click(),
  ])
  expect(await readFile(await download.path(), 'utf8')).toBe(sample)
})
test('language packs can be removed individually without deleting other packs', async ({ page }) => {
  await page.goto('/#/settings?section=offline')
  for (const lang of ['English', 'Vietnamese']) {
    await page.getByRole('button', { name: 'Install ' + lang + ' OCR' }).click()
    await expect(
      page.getByRole('button', { name: 'Remove pack ocr-' + (lang === 'English' ? 'eng' : 'vie') }),
    ).toBeVisible({ timeout: 15000 })
  }
  await page.getByRole('button', { name: 'Remove pack ocr-eng' }).click()
  await expect(page.getByRole('button', { name: 'Install English OCR' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Remove pack ocr-vie' })).toBeVisible()
  expect(
    await page.evaluate(async () => {
      const keys = await caches.keys()
      return keys.some((key) => key.endsWith(':pack:ocr-eng'))
    }),
  ).toBe(false)
})
