import { fillField } from './input'
import { test, expect, type Page } from '@playwright/test'
import { PDFDocument, PDFName, PDFDict } from 'pdf-lib'
import { readFile } from 'node:fs/promises'
import ExifReader from 'exifreader'

async function run(page: Page) {
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  const button = page.locator('button[aria-label^="Download "]').first()
  await expect(button).toBeVisible({ timeout: 15000 })
  const [output] = await Promise.all([page.waitForEvent('download'), button.click()])
  return readFile(await output.path())
}

test('EVO-015 Vietnamese form survives reopening with embedded appearance and visible ink', async ({
  page,
}) => {
  const doc = await PDFDocument.create()
  const sheet = doc.addPage([340, 100])
  doc
    .getForm()
    .createTextField('name')
    .addToPage(sheet, { x: 10, y: 20, width: 310, height: 60, borderWidth: 0 })
  const name = 'Nguyễn Đức · Alice'
  await page.goto('/#/tool/pdf-fill-form')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'form.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) })
  await fillField(page.locator('textarea').first(), JSON.stringify({ name }))
  const data = await run(page)
  const field = (await PDFDocument.load(data)).getForm().getTextField('name')
  expect(field.getText()).toBe(name)
  expect(field.acroField.getWidgets()[0].dict.lookup(PDFName.of('AP'), PDFDict).has(PDFName.of('N'))).toBe(
    true,
  )
  await page.goto('/#/tool/preview-pdf')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'filled.pdf', mimeType: 'application/pdf', buffer: data })
  await page.getByRole('button', { name: 'Run tool' }).click()
  const img = page.getByAltText('Preview of filled-page-1.png')
  await expect(img).toBeVisible({ timeout: 12000 })
  expect(
    await img.evaluate(async (el) => {
      const image = el as HTMLImageElement
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      return ctx.getImageData(18, 30, 350, 65).data.filter((v, i) => i % 4 === 0 && v < 110).length
    }),
  ).toBeGreaterThan(50)
})

test('EVO-004/016 EXIF rotation and artist, clean raster and size-matched PDF', async ({ page }) => {
  const path = 'tests/fixtures/oriented.jpg'
  const choose = async (id: string) => {
    await page.goto('/#/tool/' + id)
    await page.getByLabel('Choose files', { exact: true }).setInputFiles(path)
  }
  await choose('image-metadata')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue(/Artist: U404 Synthetic/)
  await choose('image-strip')
  const clean = await run(page)
  expect(ExifReader.load(clean).Artist).toBeUndefined()
  expect(
    await page.evaluate(async (data) => {
      const img = await createImageBitmap(new Blob([new Uint8Array(data)]))
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      return [
        img.width,
        img.height,
        ctx.getImageData(15, 12, 1, 1).data[0] > 180,
        ctx.getImageData(15, 70, 1, 1).data[2] > 180,
      ]
    }, Array.from(clean)),
  ).toEqual([45, 90, true, true])
  await choose('image-to-pdf')
  await page.getByLabel('Page size').selectOption('image')
  const bytes = await run(page)
  expect(bytes.includes('U404 Synthetic')).toBe(false)
  expect((await PDFDocument.load(bytes)).getPage(0).getSize()).toEqual({ width: 69.75, height: 103.5 })
})

test('EVO-016 direct embedding preserves the original JPEG stream', async ({ page }) => {
  const buffer = await readFile('tests/fixtures/plain.jpg')
  await page.goto('/#/tool/image-to-pdf')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'plain.jpg', mimeType: 'image/jpeg', buffer })
  const bytes = await run(page)
  expect(bytes.includes(buffer)).toBe(true)
  expect(bytes.length).toBeLessThan(buffer.length + 3000)
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
})
