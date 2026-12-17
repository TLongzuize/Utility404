import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib'
import { png, raster } from './fixtures'

const run = (page: Page, label = 'Run tool') => page.getByRole('button', { name: label, exact: true })
const choose = (page: Page, label = 'Choose files') => page.getByLabel(label, { exact: true })

async function fixture(name: string, mimeType = 'application/pdf') {
  return {
    name: name.replace(/^audit-/, ''),
    mimeType,
    buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)),
  }
}

async function downloaded(page: Page, button: Locator) {
  await expect(button).toBeVisible()
  const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
  return readFile((await file.path())!)
}

test('U404-005 palette accepts immediate keyboard input and restores trigger or moves to the destination', async ({
  page,
}) => {
  await page.goto('/#/settings')
  const trigger = page.getByRole('button', { name: 'Search all tools' })
  const search = page.getByRole('combobox', { name: 'Search by tool name or keyword' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.type('pdf')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('pdf')
  await page.keyboard.press('ArrowDown')
  await expect(search).toHaveAttribute('aria-activedescendant', 'search-1')
  await expect(page.getByRole('listbox').getByRole('option', { selected: true })).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('/')
  await page.keyboard.type('json formatter')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'JSON Formatter', exact: true })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press('Control+k')
  await page.keyboard.type('pdf')
  await expect(search).toHaveValue('pdf')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('main')).toBeFocused()
})

test('U404-006 workflow input, Run and validation fit the mobile first view', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('/#/workflows')
    await expect(page.getByRole('button', { name: 'Run workflow' })).toBeDisabled()
    await choose(page, 'Import workflow file').setInputFiles({
      name: 'mobile.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          type: 'utility404-workflow',
          version: 1,
          name: 'Mobile PDF',
          steps: [
            { tool: 'image-to-pdf', options: {} },
            { tool: 'merge-pdf', options: {} },
          ],
        }),
      ),
    })
    await expect(page.locator('#workflow-validation')).toContainText('Step 2 (Merge PDF)')
    const chooseFiles = page.getByRole('button', { name: 'Choose files', exact: true })
    const go = run(page, 'Run workflow')
    for (const control of [chooseFiles, go, page.locator('#workflow-validation')]) {
      const rect = (await control.boundingBox())!
      expect(rect.y).toBeGreaterThan(44)
      expect(rect.y + rect.height).toBeLessThan(height)
      expect(rect.x + rect.width).toBeLessThanOrEqual(width)
    }
    await expect(go).toBeDisabled()
  }
})

test('U404-007 and U404-019 Vietnamese audited paths stay readable at 320 and 390 px, with localized worker errors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#/settings')
  const language = page.getByLabel('Language', { exact: true })
  await expect(language).toHaveValue('en')
  const check = page.getByRole('checkbox', { name: 'Remember tools' })
  expect((await check.boundingBox())?.height).toBeGreaterThanOrEqual(24)
  await language.selectOption('vi')
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible()
  await page.reload()
  const cases = [
    ['tool/merge-pdf', 'Gộp PDF', ['Thả các tệp vào đây', 'Chọn ít nhất 2 tệp.']],
    ['workflows', 'Trình tạo quy trình', ['Chạy quy trình', 'Nhập JSON']],
    ['workspace', 'Không gian tệp cục bộ', ['Thêm tệp', 'Bật lưu tệp']],
    [
      'privacy',
      'Trung tâm quyền riêng tư',
      ['Sử dụng ngoại tuyến', 'Quy trình đã lưu', 'Xóa quy trình đã lưu', 'Quản lý trong Cài đặt'],
    ],
    ['settings?section=offline', 'Cài đặt', ['Sử dụng ngoại tuyến', 'Cài đặt Utility404']],
  ] as const
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 })
    for (const [route, title, text] of cases) {
      await page.goto(`/#/${route}`)
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
      for (const value of text) await expect(page.getByText(value, { exact: true }).first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Đổi kích thước ảnh và tạo PDF', exact: true }).click()
  await expect(page.getByLabel('Chiều rộng (px)')).toBeVisible()
  await expect(page.getByLabel('Cách đổi kích thước')).toHaveValue('contain')
  await expect(page.getByText('Keep aspect ratio', { exact: true })).toHaveCount(0)
  await page.goto('/#/tool/json-formatter')
  const sample = page.getByRole('button', { name: 'Thử ví dụ' })
  const save = page.getByRole('button', { name: 'Lưu tùy chọn' })
  for (const button of [sample, save]) {
    const rect = (await button.boundingBox())!
    expect(rect.width).toBeGreaterThanOrEqual(24)
    expect(rect.height).toBeGreaterThanOrEqual(24)
  }
  expect((await sample.boundingBox())!.y).toBeLessThan((await save.boundingBox())!.y)
  await page.goto('/#/tool/merge-pdf')
  await choose(page, 'Chọn tệp').setInputFiles([
    await fixture('audit-other.pdf'),
    await fixture('audit-linked.pdf'),
  ])
  await run(page, 'Chạy công cụ').click()
  await expect(page.getByRole('alert')).toContainText('linked.pdf: PDF này có nội dung tương tác')
  await page.goto('/#/tool/pdf-watermark')
  await choose(page, 'Chọn tệp').setInputFiles(await fixture('audit-pages.pdf'))
  await fillField(page.getByLabel('Văn bản đóng dấu'), '🙂')
  await run(page, 'Chạy công cụ').click()
  await expect(page.getByRole('alert')).toContainText('ký tự U+1F642')
  await expect(page.getByRole('alert')).not.toContainText('{code}')
})

test('R4 UI keeps Vietnamese controls and keyboard focus through mobile deletion and video errors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('vi')
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible()
  await page.getByLabel('Chủ đề màu', { exact: true }).selectOption('dark')
  await page.goto('/#/home')
  const theme = page.getByRole('button', { name: 'Đổi giao diện màu' })
  await expect(theme).toHaveAttribute('title', 'Đổi giao diện màu')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await theme.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.goto('/#/tool/video-frame')
  await expect(page.getByLabel('Thời điểm lấy khung hình (giây)')).toBeVisible()
  await choose(page, 'Chọn tệp').setInputFiles({
    name: 'bad.webm',
    mimeType: 'video/webm',
    buffer: Buffer.from('Synthetic malformed video'),
  })
  await run(page, 'Chạy công cụ').click()
  await expect(page.getByRole('alert')).toContainText('Trình duyệt không thể giải mã hoặc tua video này.')

  await page.goto('/#/workflows')
  const preset = 'Đổi kích thước ảnh và tạo PDF'
  await page.getByRole('button', { name: preset, exact: true }).click()
  await expect(page.getByLabel('Tên quy trình')).toHaveValue(preset)
  await expect(page.getByRole('region', { name: 'Thao tác quy trình' })).toBeFocused()
  await page.getByRole('button', { name: 'Lưu quy trình trên thiết bị', exact: true }).click()
  await expect(page.locator('.file-list').getByRole('button', { name: preset, exact: true })).toBeVisible()

  const confirmRemoval = async (trigger: Locator, next: Locator) => {
    await expect(trigger).toBeEnabled()
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('button', { name: 'Hủy', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Xác nhận', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(next).toBeFocused()
  }
  await page.goto('/#/workspace')
  await choose(page, 'Thêm tệp từ thiết bị').setInputFiles(raster())
  await expect(page.getByText('gradient.png', { exact: true })).toBeVisible()
  await confirmRemoval(
    page.getByRole('button', { name: 'Xóa tất cả tệp' }),
    page.getByRole('button', { name: 'Thêm tệp', exact: true }),
  )
  await expect(page.getByText('gradient.png', { exact: true })).toHaveCount(0)

  await page.goto('/#/privacy')
  await confirmRemoval(
    page.getByRole('button', { name: 'Xóa quy trình đã lưu' }),
    page.getByRole('link', { name: 'Xem quy trình' }),
  )
  await expect(page.getByRole('button', { name: 'Xóa quy trình đã lưu' })).toBeDisabled()
})

test('U404-008 saved workflow text counts, cancel, exact deletion and settings isolation', async ({
  page,
}) => {
  const key = 'utility404.workflows'
  const marker = 'Synthetic review watermark'
  await page.goto('/#/workflows')
  await choose(page, 'Import workflow file').setInputFiles({
    name: 'review.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        type: 'utility404-workflow',
        version: 1,
        name: 'Review watermark',
        steps: [{ tool: 'pdf-watermark', options: { watermark: marker, size: '20' } }],
      }),
    ),
  })
  await expect(page.getByLabel('Workflow name')).toHaveValue('Review watermark')
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(page.getByRole('button', { name: 'Review watermark', exact: true })).toBeVisible()
  const before = await page.evaluate((key) => localStorage.getItem(key), key)
  expect(before).toContain(marker)
  await page.goto('/#/privacy')
  await page.reload()
  await expect(
    page.getByText('Saved definitions (1) · With text options (1) · Text fields (1)'),
  ).toBeVisible()
  await expect(page.getByText(marker)).toHaveCount(0)
  await page.getByRole('button', { name: 'Reset settings' }).click()
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(before)
  await page.getByRole('link', { name: 'Review workflows' }).click()
  await expect(page.getByRole('button', { name: 'Review watermark', exact: true })).toBeVisible()
  await page.goto('/#/privacy')
  await page.getByRole('button', { name: 'Delete saved workflows' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('workflow definitions (1) and their text options (1)')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(before)
  const settings = await page.evaluate(() => localStorage.getItem('utility404.settings'))
  await page.getByRole('button', { name: 'Delete saved workflows' }).click()
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(
    page.getByText('Saved definitions (0) · With text options (0) · Text fields (0)'),
  ).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBeNull()
  expect(await page.evaluate(() => localStorage.getItem('utility404.settings'))).toBe(settings)
})

test('U404-009, U404-012: compression reports reduced and larger downloads and promotes the next action', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/tool/image-compress')
  const form = page.locator('form.tool-panel')
  const primary = form.locator('.button.primary')
  await expect(primary).toHaveText('Choose files')
  await expect(run(page)).toBeDisabled()
  const original = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(256, 256)
    const ctx = canvas.getContext('2d')!
    const frame = ctx.createImageData(256, 256)
    let seed = 6
    for (let offset = 0; offset < frame.data.length; offset += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      frame.data.set([seed >>> 24, (seed >>> 16) & 255, (seed >>> 8) & 255, 255], offset)
    }
    ctx.putImageData(frame, 0, 0)
    return Array.from(new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()))
  })
  await choose(page).setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(original),
  })
  await fillField(page.getByLabel('Output quality (%)'), '20')
  await expect(primary).toHaveText('Run tool')
  await run(page).focus()
  await page.keyboard.press('Enter')
  const download = page.getByRole('button', { name: 'Download photo-compress.jpg' })
  await expect(download).toHaveClass(/primary/)
  await expect(download).toBeFocused()
  const jpg = await downloaded(page, download)
  expect(jpg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
  expect(jpg.byteLength).toBeLessThan(original.length)
  await expect(page.getByText('The result is smaller than the input.')).toBeVisible()
  await expect(page.getByText(/^-.* B \(-.*%\)$/)).toBeVisible()
  await page.getByRole('button', { name: 'Adjust compression' }).click()
  await expect(page.getByLabel('Output format')).toBeFocused()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  const tiny = await fixture('audit-green.webp', 'image/webp')
  await choose(page).setInputFiles(tiny)
  await fillField(page.getByLabel('Output quality (%)'), '100')
  await run(page).click()
  const larger = await downloaded(page, page.getByRole('button', { name: 'Download green-compress.jpg' }))
  expect(larger.byteLength).toBeGreaterThan(tiny.buffer.byteLength)
  await expect(page.getByText('The result is larger than the input.')).toBeVisible()
  await expect(page.getByText(/^\+.* B \(\+.*%\)$/)).toBeVisible()
})

test('U404-010, U404-011, U404-021 PDF assembly guards, searchable Vietnamese glyphs and distinct metadata layers', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const plain = await fixture('audit-pages.pdf')
  const linked = await fixture('audit-linked.pdf')
  for (const id of ['merge-pdf', 'reorder-pdf-pages', 'extract-pdf-pages']) {
    await page.goto(`/#/tool/${id}`)
    await expect(page.locator('.tool-notice')).toContainText('without forms, annotations')
    await choose(page).setInputFiles(id === 'merge-pdf' ? [plain, linked] : linked)
    await run(page).click()
    await expect(page.getByRole('alert')).toContainText(
      'linked.pdf: This PDF contains interactive or structured content',
    )
  }
  await page.goto('/#/tool/merge-pdf')
  await choose(page).setInputFiles([plain, await fixture('audit-other.pdf')])
  await run(page).click()
  const merged = await downloaded(page, page.getByRole('button', { name: 'Download merged.pdf' }))
  expect((await PDFDocument.load(merged)).getPageCount()).toBe(3)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('/#/tool/pdf-watermark')
  await choose(page).setInputFiles(plain)
  await fillField(page.getByLabel('Watermark text'), 'Đà Nẵng'.normalize('NFD'))
  await run(page).click()
  const bytes = await downloaded(page, page.getByRole('button', { name: 'Download pages-watermark.pdf' }))
  const fontRequests = requests.filter((url) => url.endsWith('LiberationSans-Regular.ttf'))
  expect(fontRequests).toEqual([e2eOrigin + '/pdf-assets/standard_fonts/LiberationSans-Regular.ttf'])
  await page.goto('/#/tool/pdf-to-text')
  await choose(page).setInputFiles({ name: 'watermarked.pdf', mimeType: 'application/pdf', buffer: bytes })
  await run(page).click()
  await expect(page.getByLabel('Result text')).toHaveValue(/Đà Nẵng/)
  const xmp = await fixture('audit-with-xmp.pdf')
  await page.goto('/#/tool/pdf-edit-metadata')
  await expect(page.locator('.tool-notice')).toContainText('PDF Info dictionary')
  await expect(page.locator('.tool-notice')).toContainText('Embedded XMP metadata is preserved')
  await choose(page).setInputFiles(xmp)
  await fillField(page.getByLabel('Title', { exact: true }), 'Updated Info Title')
  await run(page).click()
  const edited = await PDFDocument.load(
    await downloaded(page, page.getByRole('button', { name: 'Download with-xmp-edit-metadata.pdf' })),
    { updateMetadata: false },
  )
  const original = await PDFDocument.load(xmp.buffer, { updateMetadata: false })
  expect(edited.getTitle()).toBe('Updated Info Title')
  const readXmp = (pdf: PDFDocument) => {
    const stream = pdf.catalog.lookup(PDFName.of('Metadata'))
    expect(stream).toBeInstanceOf(PDFRawStream)
    return (stream as PDFRawStream).getContents()
  }
  expect(readXmp(edited)).toEqual(readXmp(original))
})

test('U404-016 checks bounded raster geometry before decoding and allows a retry', async ({ page }) => {
  await page.goto('/#/tool/image-resize')
  const huge = Buffer.from(png)
  huge.writeUInt32BE(100000, 16)
  huge.writeUInt32BE(100000, 20)
  await choose(page).setInputFiles({ name: 'oversized.png', mimeType: 'image/png', buffer: huge })
  const form = page.locator('form.tool-panel')
  await expect(form.getByRole('button', { name: 'Save options' })).toBeEnabled()
  await run(page).click()
  await expect(page.getByRole('alert')).toContainText('working budget')
  await expect(page.getByRole('button', { name: /Download oversized/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Remove oversized.png' }).click()
  await choose(page).setInputFiles(raster())
  await fillField(page.getByLabel('Width (pixels)'), '7')
  await fillField(page.getByLabel('Height (pixels)'), '7')
  await run(page).click()
  const bytes = await downloaded(page, page.getByRole('button', { name: 'Download gradient-resize.png' }))
  expect(bytes.readUInt32BE(16)).toBe(7)
})

test('U404-020 video properties separates the container from a supplied MIME label and unknown codec', async ({
  page,
}) => {
  await page.goto('/#/tool/video-metadata')
  const webm = await fixture('audit-red-blue.webm', 'video/webm')
  for (const mimeType of ['video/webm', '']) {
    // The native picker infers MIME from the extension. Exercise an actual untyped File as well.
    await choose(page).evaluate(
      (element, { bytes, mimeType }) => {
        const input = element as HTMLInputElement
        const transfer = new DataTransfer()
        transfer.items.add(new File([new Uint8Array(bytes)], 'red-blue.webm', { type: mimeType }))
        input.files = transfer.files
        input.dispatchEvent(new Event('change', { bubbles: true }))
      },
      { bytes: Array.from(webm.buffer), mimeType },
    )
    await run(page).click()
    await expect(page.getByLabel('Result text')).toHaveValue(/Container \(file header\): WebM/)
    const text = await page.getByLabel('Result text').inputValue()
    expect(text).toContain(`Declared MIME type: ${mimeType || 'Unavailable'}\n`)
    await expect(page.getByLabel('Result text')).toHaveValue(/Codec: Unknown/)
  }
})
