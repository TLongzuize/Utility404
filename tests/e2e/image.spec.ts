import { fillField } from './input'
import { readFile } from 'node:fs/promises'
import { BlobReader, ZipReader } from '@zip.js/zip.js/index-native.js'
import { expect, test } from '@playwright/test'
import { png, raster } from './fixtures'

test('batch image resizing produces valid previews and a ZIP with the requested dimensions', async ({
  page,
}) => {
  await page.goto('/#/tool/image-resize')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles([raster(), raster('other.png')])
  await fillField(page.getByLabel('Width (pixels)'), '8')
  await fillField(page.getByLabel('Height (pixels)'), '8')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const preview = page.locator('.result-files').first()
  await expect(preview).toContainText('other-resize.png')
  await expect(page.getByAltText('Preview of gradient-resize.png')).toBeVisible()
  await fillField(page.getByLabel('Output filename'), 'small')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download all as ZIP' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('small.zip')
  const archive = new ZipReader(new BlobReader(new Blob([await readFile((await download.path())!)])))
  try {
    const entries = await archive.getEntries()
    expect(entries.map((item) => item.filename)).toEqual(['small-1.png', 'small-2.png'])
    for (const entry of entries) {
      if (entry.directory) throw new Error('Unexpected directory')
      const bytes = Buffer.from(await entry.arrayBuffer())
      expect(bytes.subarray(0, 8)).toEqual(png.subarray(0, 8))
      expect(bytes.readUInt32BE(16)).toBe(8)
      expect(bytes.readUInt32BE(20)).toBe(6)
    }
  } finally {
    await archive.close()
  }
})

test('mislabeled, empty and invalid crop inputs fail visibly and can recover', async ({ page }) => {
  await page.goto('/#/tool/image-crop')
  const picker = page.getByLabel('Choose files', { exact: true })
  await picker.setInputFiles({ name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) })
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toContainText('empty files')
  await picker.setInputFiles({ name: 'wrong.png', mimeType: 'image/png', buffer: Buffer.from('invalid') })
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toContainText('file signature')
  await picker.setInputFiles(raster())
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toContainText('width')
  await fillField(page.getByLabel('Width (pixels)'), '4')
  await fillField(page.getByLabel('Height (pixels)'), '4')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('button', { name: 'Download gradient-crop.png' })).toBeVisible()
})

test('image Base64 decoder preserves the original bytes', async ({ page }) => {
  await page.goto('/#/tool/base64-image')
  await fillField(page.getByLabel('Base64 image data'), `data:image/png;base64,${png.toString('base64')}`)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download decoded.png' }).click()
  expect(await readFile((await (await pending).path())!)).toEqual(png)
})

test('remaining image tools generate the advertised result types', async ({ page }) => {
  const configurations = [
    { id: 'image-convert', output: 'gradient-convert.png' },
    { id: 'image-compress', output: 'gradient-compress.jpg', jpeg: true },
    { id: 'image-rotate', output: 'gradient-rotate.png' },
    { id: 'image-strip', output: 'gradient-strip.png' },
    { id: 'image-watermark', output: 'gradient-watermark.png' },
    { id: 'image-filter', output: 'gradient-filter.png' },
    { id: 'image-compare', output: 'image-difference.png', pair: true },
    { id: 'image-collage', output: 'collage.png', pair: true },
    { id: 'favicon', output: 'favicon.ico', ico: true },
  ]
  for (const item of configurations) {
    await page.goto(`/#/tool/${item.id}`)
    await page
      .getByLabel('Choose files', { exact: true })
      .setInputFiles(item.pair ? [raster(), raster('compare.png')] : raster())
    if (item.id === 'image-watermark') await fillField(page.getByLabel('Watermark text'), 'U')
    await page.getByRole('button', { name: 'Run tool', exact: true }).click()
    const button = page.getByRole('button', { name: `Download ${item.output}`, exact: true })
    await expect(button).toBeVisible()
    const pending = page.waitForEvent('download')
    await button.click()
    const bytes = await readFile((await (await pending).path())!)
    if (item.jpeg) expect(bytes.subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]))
    else if (item.ico) expect(bytes.subarray(0, 6)).toEqual(Buffer.from([0, 0, 1, 0, 3, 0]))
    else expect(bytes.subarray(0, 8)).toEqual(png.subarray(0, 8))
  }
  for (const [id, expected] of [
    ['image-colors', /^#[a-f\d]{6}/],
    ['image-metadata', /Width: 16/],
    ['image-base64', /^data:image\/png;base64,/],
  ] as const) {
    await page.goto(`/#/tool/${id}`)
    await page.getByLabel('Choose files', { exact: true }).setInputFiles(raster())
    await page.getByRole('button', { name: 'Run tool' }).click()
    await expect(page.getByLabel('Result text')).toHaveValue(expected)
  }
})

test('PNG hides lossy quality across image tools and restores the chosen value', async ({ page }) => {
  const format = page.getByRole('combobox', { name: 'Output format', exact: true })
  const quality = page.getByLabel('JPEG / WebP quality (%)')
  for (const id of ['resize', 'crop', 'rotate', 'watermark', 'filter', 'collage', 'convert']) {
    await page.goto('/#/tool/image-' + id)
    await expect(page.locator('.tool-heading use[href$="#tool-image-' + id + '"]')).toBeAttached()
    await expect(format).toHaveValue('png')
    await expect(quality).toHaveCount(0)
    await format.selectOption('jpeg')
    await fillField(quality, '63')
    await format.selectOption('png')
    await expect(quality).toHaveCount(0)
    await format.selectOption('webp')
    await expect(quality).toHaveValue('63')
  }
  await fillField(quality, '')
  await format.selectOption('png')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(raster())
  await page.getByRole('button', { name: 'Run tool' }).click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /^Download .*\.png$/ }).click(),
  ])
  expect((await readFile((await file.path())!)).subarray(0, 8)).toEqual(png.subarray(0, 8))
  await page.goto('/#/tool/image-compress')
  await expect(page.getByLabel('Output quality (%)')).toBeVisible()
})
