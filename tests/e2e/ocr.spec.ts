import { fillField } from './input'
import { startStatic } from '../../scripts/serve-static.mjs'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PDFDocument, degrees } from 'pdf-lib'
test.use({ serviceWorkers: 'allow' })
const sample = 'The quick brown fox jumps over the lazy dog'
test('OCR reads a Vietnamese image offline with no external requests', async ({ page, context }) => {
  test.setTimeout(60000)
  // Isolate the worker scope from prior browser contexts. Shut the server
  // down after installing, before the first tool import or offline reload.
  const server = await startStatic({ root: 'dist', prefix: 'Utility404' })
  const external: string[] = []
  context.on('request', (r) => {
    if (r.url().startsWith('http') && (!r.url().startsWith(server.url) || r.method() !== 'GET'))
      external.push(r.method())
  })
  try {
    await page.goto(server.url + '#/settings?section=offline')
    await page.getByRole('button', { name: 'Install Vietnamese OCR' }).click()
    await expect(page.getByText('Offline pack installed.', { exact: true })).toBeVisible({ timeout: 20000 })
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated')
  } finally {
    await server.close()
  }
  await context.setOffline(true)
  await page.waitForFunction(() => !navigator.onLine)
  await page.goto(server.url + '#/tool/image-ocr')
  await expect(page.getByLabel('Recognition language')).toBeVisible()
  await page.reload()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles('tests/fixtures/ocr-vie.png')
  await page.getByLabel('Recognition language').selectOption('vie')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Nguyễn Đức học tiếng Việt ở Hà Nội', {
    timeout: 25000,
  })
  expect(external).toEqual([])
})
test('sideways Vietnamese scan is recovered without changing the original image', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/#/tool/image-ocr')
  const bytes = await readFile('tests/fixtures/ocr-vie.png')
  const sideways = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: 'image/png' }))
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.height
    canvas.height = bitmap.width
    const ctx = canvas.getContext('2d')!
    ctx.translate(0, canvas.height)
    ctx.rotate(-Math.PI / 2)
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    return canvas.toDataURL().split(',')[1]
  }, Array.from(bytes))
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'Tài liệu.png', mimeType: 'image/png', buffer: Buffer.from(sideways, 'base64') })
  await page.getByLabel('Recognition language').selectOption('vie')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Nguyễn Đức học tiếng Việt ở Hà Nội', {
    timeout: 25000,
  })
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
  await fillField(page.getByLabel('Pages', { exact: true }), '2')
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

test('sideways A4 scan preserves every line and the upright page', async ({ page }) => {
  test.setTimeout(60000)
  const doc = await PDFDocument.create()
  const img = await doc.embedPng(await readFile('tests/fixtures/ocr-vie.png'))
  for (const landscape of [true, false]) {
    const sheet = doc.addPage(landscape ? [842, 595] : [595, 842])
    for (const offset of [88, 200, 312]) {
      const w = 520,
        h = (w * img.height) / img.width
      sheet.drawImage(
        img,
        landscape
          ? { x: offset + h, y: 36, width: w, height: h, rotate: degrees(90) }
          : { x: 36, y: 842 - offset - h, width: w, height: h },
      )
    }
  }
  const data = Buffer.from(await doc.save())
  await page.goto('/#/tool/pdf-ocr')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'Bản quét.pdf', mimeType: 'application/pdf', buffer: data })
  await page.getByLabel('Recognition language').selectOption('vie')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const actual = await page.getByLabel('Result text').inputValue({ timeout: 35000 })
  const sentences = actual.split('\f').map((s) => s.trim().replace(/\s+/g, ' '))
  const line = 'Nguyễn Đức học tiếng Việt ở Hà Nội'
  const text = [line, line, line].join(' ')
  expect(sentences).toEqual([text, text])
})
