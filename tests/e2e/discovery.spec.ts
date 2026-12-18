import { fillField } from './input'
import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import { BlobReader, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js/index-native.js'
import { raster } from './fixtures'

async function download(page: Page, button: Locator) {
  // A two-step workflow may still be processing when a normal UI assertion times out.
  await expect(button).toBeVisible({ timeout: 15_000 })
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return readFile((await file.path())!)
}

test('navigation during startup opens the requested tool without a second reload', async ({ page }) => {
  await page.addInitScript(() => {
    // Replay a hash change between the initial render and the first subscription.
    // Deliver it immediately so a later browser event cannot hide a stale route.
    const listen = window.addEventListener
    window.addEventListener = new Proxy(listen, {
      apply(target, receiver, args) {
        if (args[0] === 'hashchange') {
          window.addEventListener = listen
          const oldURL = location.href
          history.replaceState(history.state, '', '#/tool/image-ocr')
          window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }))
        }
        return Reflect.apply(target, receiver, args)
      },
    })
  })
  await page.goto('/#/settings?section=offline')
  await expect(page).toHaveURL(/#\/tool\/image-ocr$/)
  await expect(page.getByLabel('Recognition language')).toBeVisible()
  await page.goto('/#/tool/json-formatter')
  await expect(page.getByLabel('JSON input', { exact: true })).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Recognition language')).toBeVisible()
})

test('U404-013, U404-014 search and common jobs start in the first viewport and rank by task', async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('/#/home')
    const tools = page.getByRole('navigation', { name: 'Common tasks' })
    const direct = tools.getByRole('link', { name: 'Merge PDF', exact: true })
    const input = page.getByRole('searchbox', { name: 'Find a tool' })
    for (const control of [direct, input]) {
      const rect = (await control.boundingBox())!
      expect(rect.y).toBeGreaterThanOrEqual(0)
      expect(rect.y + rect.height).toBeLessThan(height)
      expect(rect.x + rect.width).toBeLessThanOrEqual(width)
    }
    const brand = width < 651 ? page.locator('.mobile-brand') : page.locator('.sidebar .brand')
    await expect(brand).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  const input = page.getByRole('searchbox', { name: 'Find a tool' })
  await fillField(input, 'png compress')
  await input.press('Enter')
  const first = page.locator('.tool-card').first()
  await expect(first).toContainText('Image Compressor')
  await expect(first).toContainText('JPEG / PNG / WebP')
  await expect(first).toContainText('Image Tools · stable')
  const catalog = page.getByRole('searchbox', { name: 'Search this catalog' })
  await fillField(catalog, 'base64 to file')
  await expect(first).toContainText('Base64 to File')
  await fillField(catalog, 'no tool matches zzzxq')
  await expect(page.getByRole('heading', { name: 'No matching tools' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(catalog).toHaveValue('')
  await page.getByRole('button', { name: 'Search all tools' }).click()
  await expect(page.getByRole('group', { name: 'Commands', exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Tools', exact: true })).toBeVisible()
  const palette = page.getByRole('combobox', { name: 'Search by tool name or keyword' })
  await fillField(palette, 'pdf')
  await expect(page.getByRole('option', { name: /pdf.*PDF Tools.*stable/i }).first()).toBeVisible()
  await expect(page.getByRole('option', { name: /View all \d+ matching tools/ })).toBeAttached()
  await palette.press('ArrowUp')
  await expect(page.getByRole('option', { selected: true })).toContainText('View all')
  await palette.press('Enter')
  await expect(catalog).toHaveValue('pdf')
  expect(await page.locator('.tool-card').count()).toBeGreaterThan(8)
})

test('U404-026 batch review retains input order, offers per-file previews and exports only successful results', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/tool/image-resize')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles([
      raster('first.png'),
      { name: 'damaged.png', mimeType: 'image/png', buffer: Buffer.from('not image bytes') },
      raster('last.png'),
      { name: 'empty.png', mimeType: 'image/png', buffer: Buffer.alloc(0) },
    ])
  await fillField(page.getByLabel('Width (pixels)'), '8')
  await fillField(page.getByLabel('Height (pixels)'), '8')
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  await expect(page.getByText('Batch review: 2 succeeded · 2 failed')).toBeVisible()
  const list = page.getByRole('list', { name: 'File results' })
  const entries = list.getByRole('listitem')
  await expect(entries).toHaveCount(4)
  await expect(entries.nth(0)).toContainText('first.png · Completed')
  await expect(entries.nth(0)).toContainText('image/png')
  await expect(entries.nth(1)).toContainText('damaged.png')
  await expect(entries.nth(1)).toContainText('file signature')
  await expect(entries.nth(2)).toContainText('last-resize.png')
  await expect(entries.nth(3)).toContainText('empty files')
  const preview = page.getByRole('button', { name: 'Preview last-resize.png' })
  await preview.click()
  await expect(preview).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByAltText('Preview of last-resize.png')).toBeVisible()
  const zipped = await download(page, page.getByRole('button', { name: 'Download successful files as ZIP' }))
  const zip = new ZipReader(new BlobReader(new Blob([new Uint8Array(zipped)])))
  try {
    const files = (await zip.getEntries()).filter((entry) => !entry.directory)
    expect(files.map((entry) => entry.filename)).toEqual(['first-resize.png', 'last-resize.png'])
    for (const entry of files) {
      const bytes = Buffer.from(await entry.getData(new Uint8ArrayWriter(), { checkSignature: true }))
      expect(bytes.toString('hex', 0, 8)).toBe('89504e470d0a1a0a')
      expect(bytes.readUInt32BE(16)).toBe(8)
    }
  } finally {
    await zip.close()
  }
  await page.getByRole('button', { name: 'Send successful files to tool', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('2 selected files')
  await dialog.getByLabel('Destination tool').selectOption('image-to-pdf')
  await dialog.getByRole('button', { name: 'Open tool' }).click()
  await expect(page.getByRole('button', { name: 'Remove first-resize.png' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove last-resize.png' })).toBeVisible()
})

test('U404-027 sample presets document I/O and run real PDF, ZIP and exact-text outputs', async ({
  page,
}) => {
  await page.goto('/#/workflows')
  const presets = page.locator('.workflow-presets')
  await expect(presets.locator('article')).toHaveCount(7)
  await expect(presets.getByText('Word counts from recognized text')).toBeVisible()
  await expect(presets.getByText('One PDF with one page per image')).toBeVisible()
  await expect(presets.getByText('One ZIP with renamed entries in input order')).toBeVisible()
  const sample = (name: string) => page.getByRole('button', { name: `Use sample inputs for ${name}` })
  const run = page.getByRole('button', { name: 'Run workflow', exact: true })
  await sample('Resize images and make a PDF').click()
  await expect(page.getByLabel('Workflow name')).toHaveValue('Resize images and make a PDF')
  await run.click()
  const pdfBytes = await download(page, page.getByRole('button', { name: 'Download images.pdf' }))
  expect((await PDFDocument.load(pdfBytes)).getPageCount()).toBe(1)
  await sample('Rename files and create a ZIP').click()
  await run.click()
  const zipBytes = await download(page, page.getByRole('button', { name: 'Download archive.zip' }))
  const archive = new ZipReader(new BlobReader(new Blob([new Uint8Array(zipBytes)])))
  try {
    const entries = await archive.getEntries()
    expect(entries.map((item) => [item.filename, item.uncompressedSize])).toEqual([
      ['file-1.txt', 17],
      ['file-2.txt', 0],
    ])
  } finally {
    await archive.close()
  }
  await sample('Format JSON and export CSV').click()
  await run.click()
  const result = await download(page, page.getByRole('button', { name: 'Download result', exact: true }))
  expect(result.toString('utf8')).toBe('city,value\r\nĐà Nẵng,1e-400\r\nHà Nội,2')
})

test('U404-013, U404-014 Vietnamese mobile discovery, keyboard focus and dark contrast', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('vi')
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible()
  await page.getByRole('button', { name: 'Đổi giao diện màu' }).click()
  await page.goto('/#/home')
  const discovery = page.getByRole('navigation', { name: 'Tác vụ thường dùng' })
  await expect(discovery.getByRole('link', { name: 'Gộp PDF' })).toBeVisible()
  const browser = page.getByRole('searchbox', { name: 'Tìm công cụ' })
  await browser.focus()
  const width = await browser.evaluate((element) => getComputedStyle(element.closest('label')!).borderWidth)
  expect(parseFloat(width)).toBeGreaterThan(0)
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('combobox')).toBeFocused()
  await page.keyboard.type('gop pdf')
  await expect(page.getByRole('option', { selected: true })).toContainText('Gộp PDF')
  const audit = await new AxeBuilder({ page })
    .include('.search-modal')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(audit.violations).toEqual([])
  await page.keyboard.press('Escape')
  await expect(browser).toBeFocused()
})
