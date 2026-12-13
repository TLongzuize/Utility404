import { readFile } from 'node:fs/promises'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, test } from '@playwright/test'
import { png, raster } from './fixtures'

async function documentFixture() {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([160, 90])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  page.drawText('Utility404 local PDF', { font, size: 12, x: 15, y: 41 })
  return { name: 'test.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf.save()) }
}

test('PDF text layer and self-hosted PNG rendering work in a worker', async ({ page }) => {
  const fixture = await documentFixture()
  await page.goto('/#/tool/pdf-to-text')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(fixture)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Utility404 local PDF')
  await page.goto('/#/tool/preview-pdf')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(fixture)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByAltText('Preview of test-page-1.png')).toBeVisible()
  const hasInk = await page.getByAltText('Preview of test-page-1.png').evaluate(async (element) => {
    const image = element as HTMLImageElement
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const paint = canvas.getContext('2d')!
    paint.drawImage(image, 0, 0)
    return paint
      .getImageData(0, 0, canvas.width, canvas.height)
      .data.some((channel, index) => index % 4 === 0 && channel < 128)
  })
  expect(hasInk).toBe(true)
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download test-page-1.png' }).click()
  const file = await pending
  const bytes = await readFile((await file.path())!)
  expect(bytes.subarray(0, 8)).toEqual(png.subarray(0, 8))
  expect(bytes.readUInt32BE(16)).toBe(200)
  expect(bytes.readUInt32BE(20)).toBe(113)
})

test('Image to PDF creates actual pages from two images', async ({ page }) => {
  await page.goto('/#/tool/image-to-pdf')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles([raster(), raster('next.png')])
  await page.getByLabel('Page size').selectOption('letter')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download images.pdf' }).click()
  const file = await pending
  const pdf = await PDFDocument.load(await readFile((await file.path())!))
  expect(pdf.getPageCount()).toBe(2)
  expect(pdf.getPage(0).getWidth()).toBe(612)
  expect(pdf.getPage(0).node.Contents()).toBeDefined()
})
