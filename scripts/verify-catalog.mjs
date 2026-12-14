// Exercise the deployed UI under a project prefix with synthetic fixtures.
// The report contains outcomes and sizes only, never the contents of inputs or secrets.
import assert from 'node:assert/strict'
import { createHash, createHmac, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, extname } from 'node:path'
import { PDFDocument } from 'pdf-lib'
import { chromium, devices, firefox, webkit } from 'playwright'
import { startStatic } from './serve-static.mjs'

const output = process.argv[2] ?? 'release/catalog.json'
const root = process.argv[3] ?? 'dist'
const profile = process.argv[4] ?? 'chromium'
const offline = process.argv.includes('--offline')
const engine = new Map([
  ['chromium', chromium],
  ['mobile', chromium],
  ['firefox', firefox],
  ['webkit', webkit],
]).get(profile)
assert(engine, 'Expected chromium, mobile, firefox or webkit')
const fixture = async (name, mimeType) => ({
  name,
  mimeType,
  buffer: await readFile('tests/fixtures/' + name),
})
const png = await fixture('audit-red-alpha.png', 'image/png')
const wav = await fixture('audit-tone.wav', 'audio/wav')
const movie = await fixture('audit-red-blue.webm', 'video/webm')
const pages = await fixture('audit-pages.pdf', 'application/pdf')
const doc = await PDFDocument.create()
doc
  .getForm()
  .createTextField('note')
  .addToPage(doc.addPage([240, 240]), { x: 15, y: 20, width: 160, height: 30 })
const form = { name: 'fields.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) }
const data = { name: 'input.txt', mimeType: 'text/plain', buffer: Buffer.from('Hello Utility404') }
const secret = randomUUID()
const digest = createHash('sha256').update(data.buffer).digest('hex')
const saved = new Map()
const server = await startStatic({ root, prefix: 'utility404' })
const browser = await engine.launch()
const catalog = JSON.parse(await readFile('catalog/stable.json', 'utf8'))
const { versions } = JSON.parse(await readFile('catalog/versions.lock.json', 'utf8'))
const results = []
const problems = []

const ocrImage = await fixture('ocr-eng.png', 'image/png')
const pageDoc = await PDFDocument.create()
const scan = await pageDoc.embedPng(ocrImage.buffer)
pageDoc.addPage([740, 82.5]).drawImage(scan, { width: 740, height: 82.5 })
const ocrPdf = { name: 'ocr.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pageDoc.save()) }
const docx = await fixture(
  'paragraph.docx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
)
function inputs(id) {
  if (id === 'docx-text') return docx
  if (id === 'image-ocr') return ocrImage
  if (id === 'pdf-ocr') return ocrPdf
  if (id === 'pdf-fill-form') return form
  if (id === 'merge-pdf') return [pages, { ...pages, name: 'second.pdf' }]
  if (id === 'image-to-pdf') return png
  if (id === 'qr-reader') return saved.get('qr-generator')
  if (id === 'zip-extract' || id === 'zip-view') return saved.get('zip-create')
  if (id === 'file-decrypt') return saved.get('file-encrypt')
  if (id.includes('pdf')) return pages
  if (id.startsWith('video-')) return movie
  const file = id.startsWith('audio-') ? wav : id.startsWith('image-') || id === 'favicon' ? png : data
  return [
    'image-collage',
    'image-compare',
    'audio-merge',
    'file-duplicates',
    'file-compare',
    'file-join',
  ].includes(id)
    ? [file, { ...file, name: 'second' + extname(file.name) }]
    : file
}

async function configure(page, id) {
  const field = (label) => page.getByLabel(label).first()
  const sample = page.getByRole('button', { name: 'Try an example' })
  if (await sample.count()) await sample.click()
  const choose = page.locator('input.file-input')
  if (await choose.count()) await choose.setInputFiles(inputs(id))
  if (id === 'image-crop') {
    await field('Width (pixels)').fill('4')
    await field('Height (pixels)').fill('4')
  }
  if (id.endsWith('-watermark')) await field('Watermark text').fill('Utility404')
  if (id === 'file-integrity') await field('Expected checksum').fill(digest)
  if (['file-encrypt', 'file-decrypt', 'hmac-generator'].includes(id))
    await page.locator('form input[type=password]').fill(secret)
  if (['remove-pdf-pages', 'extract-pdf-pages', 'reorder-pdf-pages'].includes(id)) {
    await page
      .locator('form .control-grid input:not([type=checkbox])')
      .first()
      .fill(id === 'reorder-pdf-pages' ? '2,1' : '1')
  }
  const values = {
    'pdf-fill-form': '{"note":"local"}',
    'base64-image': png.buffer.toString('base64'),
    'base64-file': data.buffer.toString('base64'),
    'hmac-generator': 'local',
    'jwt-inspector': 'eyJhbGciOiJub25lIn0.eyJhIjoxfQ.',
  }
  if (values[id]) await page.locator('form textarea').first().fill(values[id])
}

async function verify(page, id, button) {
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  const name = download.suggestedFilename()
  const buffer = await readFile(await download.path())
  const extension = extname(name).toLowerCase()
  assert(buffer.length > 0 && !/[/\\]/.test(name))
  if (['file-decrypt', 'base64-file', 'zip-extract', 'file-rename', 'file-split'].includes(id))
    assert(buffer.equals(data.buffer))
  if (id === 'file-join') assert(buffer.equals(Buffer.concat([data.buffer, data.buffer])))
  if (id === 'base64-image') assert(buffer.equals(png.buffer))
  if (extension === '.pdf') {
    const pdf = await PDFDocument.load(buffer)
    const counts = {
      'merge-pdf': 4,
      'image-to-pdf': 1,
      'pdf-fill-form': 1,
      'split-pdf': 1,
      'extract-pdf-pages': 1,
      'remove-pdf-pages': 1,
    }
    assert.equal(pdf.getPageCount(), counts[id] ?? 2)
    if (id === 'pdf-fill-form') assert.equal(pdf.getForm().getTextField('note').getText(), 'local')
  } else if (['.png', '.jpeg', '.jpg', '.webp'].includes(extension)) {
    const dims = await page.evaluate(async (bytes) => {
      const image = await createImageBitmap(
        new Blob([Uint8Array.from(atob(bytes), (ch) => ch.charCodeAt(0))]),
      )
      const size = [image.width, image.height]
      image.close()
      return size
    }, buffer.toString('base64'))
    assert(dims.every((n) => n > 0))
    if (id === 'image-crop') assert.deepEqual(dims, [4, 4])
  } else if (extension === '.wav') {
    assert.equal(buffer.toString('ascii', 0, 4), 'RIFF')
    assert.equal(buffer.toString('ascii', 8, 12), 'WAVE')
    assert.equal(buffer.readUInt32LE(4) + 8, buffer.length)
    assert.equal(buffer.readUInt16LE(20), 1)
    const channels = buffer.readUInt16LE(22),
      rate = buffer.readUInt32LE(24)
    assert(channels > 0 && rate > 0)
    assert.equal(buffer.readUInt16LE(34), 16)
    assert.equal(buffer.readUInt32LE(28), rate * channels * 2)
    assert.equal(buffer.readUInt32LE(40) + 44, buffer.length)
    assert.equal((buffer.length - 44) % (channels * 2), 0)
    assert(
      buffer.subarray(44).some((byte) => byte !== 0),
      'Synthetic tone became silent',
    )
  } else if (extension === '.ico') assert.equal(buffer.readUInt32LE(0), 65536)
  else if (extension === '.u404') assert.equal(buffer.toString('ascii', 0, 8), 'U404AES1')
  else if (extension === '.zip') assert.equal(buffer.readUInt32LE(0), 0x04034b50)
  else if (
    !['file-decrypt', 'base64-file', 'zip-extract', 'file-rename', 'file-split', 'file-join'].includes(id)
  ) {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
    assert(text.trim().length > 0)
    const sample = 'Utility404 keeps your files on your device.\nEvery small task has a place here.'
    const exact = {
      'json-validator': 'Valid JSON.',
      'json-minifier': '{"project":"Utility404","local":true,"tools":["text","developer"]}',
      base64: Buffer.from(sample).toString('base64'),
      'url-encoder': 'Utility404%20%2F%20local%20tools%3F',
      'unix-timestamp': '2024-01-01T00:00:00.000Z',
      'case-converter': sample.toUpperCase(),
      'line-dedupe': 'pdf\nimage\ntext',
      'sort-lines': 'Page 1\nPage 10\nPage 2',
      'find-replace': 'Welcome world! Welcome again.',
    }
    if (Object.hasOwn(exact, id)) assert.equal(text, exact[id])
    if (id === 'json-formatter')
      assert.deepEqual(JSON.parse(text), { project: 'Utility404', local: true, tools: ['text', 'developer'] })
    if (id.endsWith('-ocr')) assert.equal(text, 'The quick brown fox jumps over the lazy dog')
    if (id === 'docx-text') assert.equal(text, 'Nguyễn Đức & Alice\nSecond')
    if (id === 'word-frequency') assert.equal(text, 'bình\t2\nminh\t1\nyên\t1')
    if (id === 'slug-maker') assert.equal(text, 'duong-den-da-nang')
    if (id === 'json-paths') assert.deepEqual(JSON.parse(text), ['/a~1b/0', '/a~1b/1/~0'])
    if (id === 'loan-payment') assert.equal(JSON.parse(text).monthly.toFixed(2), '365.06')
    if (id === 'descriptive-stats') assert.equal(JSON.parse(text).median, 6.5)
    if (id === 'pdf-inspect') assert.equal(JSON.parse(text).length, 2)
    if (extension === '.json') JSON.parse(text)
    if (id === 'file-checksum' || id === 'file-integrity') assert(text.startsWith(digest))
    if (id === 'hmac-generator') assert(text === createHmac('sha256', secret).update('local').digest('hex'))
    if (id === 'file-base64') assert.equal(text, data.buffer.toString('base64'))
    if (id === 'qr-reader') assert.equal(text, 'Utility404 — Everything you need.')
    if (id === 'aspect-ratio') assert(text.includes('16:9'))
    if (id === 'uuid-generator') assert(/^[a-f0-9-]{36}/i.test(text))
    const displayed = page.locator('textarea.result-text')
    if (await displayed.count()) assert.equal(text.replaceAll('\r\n', '\n'), await displayed.inputValue())
  }
  if (['qr-generator', 'file-encrypt', 'zip-create'].includes(id)) {
    const mimeType =
      id === 'qr-generator'
        ? 'image/png'
        : id === 'zip-create'
          ? 'application/zip'
          : 'application/octet-stream'
    saved.set(id, { name, mimeType, buffer })
  }
  return { extension, bytes: buffer.length }
}

try {
  const page = await browser.newPage({
    ...(profile === 'mobile' ? devices['Pixel 7'] : {}),
    serviceWorkers: 'allow',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (error) => problems.push(error.name))
  page.context().on('request', (request) => {
    if (
      /^https?:/.test(request.url()) &&
      (!request.url().startsWith(server.url) || request.method() !== 'GET')
    )
      problems.push('Unexpected request')
  })
  if (offline) {
    await page.goto(server.url + '#/settings?section=offline')
    await page.getByRole('button', { name: 'Install all engines' }).click()
    await page.getByText('Offline pack installed.', { exact: true }).waitFor({ timeout: 60_000 })
    await page.context().setOffline(true)
  }
  await page.goto(server.url + '#/tools')
  if (offline) await page.reload()
  await page.locator('.tool-card-link').last().waitFor()
  const ids = await page
    .locator('.tool-card-link')
    .evaluateAll((links) => links.map((link) => link.hash.slice(7)))
  assert.deepEqual([...ids].sort(), Object.keys(catalog).sort())
  for (const id of ids) {
    try {
      await page.goto(server.url + '#/tool/' + id)
      await page.locator('.tool-heading use[href$="#tool-' + id + '"]').waitFor({ state: 'attached' })
      if (offline) await page.getByText('Ready offline', { exact: true }).waitFor()
      const version = versions[id]
      assert(
        version && (await page.locator('.tool-details').textContent()).includes(version + ' · stable'),
        'Wrong tool version for ' + id,
      )
      await configure(page, id)
      await page.getByRole('button', { name: 'Run tool', exact: true }).click()
      const controls = page.locator('button[aria-label^="Download "], .text-download button')
      await controls.or(page.locator('[role=alert]')).first().waitFor()
      assert(await controls.count(), 'Tool returned an error')
      const downloads = []
      for (const button of await controls.all()) downloads.push(await verify(page, id, button))
      results.push({ id, version, downloads, passed: true })
    } catch (error) {
      console.log(
        id,
        error.name,
        error.stack?.split('\n').find((line) => line.includes('verify-catalog.mjs')),
      )
      results.push({ id, passed: false, error: error.name })
    }
  }
  const passed = results.filter((r) => r.passed).length
  const downloads = results.reduce((sum, r) => sum + (r.downloads?.length ?? 0), 0)
  console.log({ passed, downloads, problems })
  await mkdir(dirname(output), { recursive: true })
  await writeFile(
    output,
    JSON.stringify(
      { profile, offline, version: browser.version(), passed, downloads, problems, results },
      null,
      2,
    ),
  )
  assert.deepEqual(problems, [])
  assert.equal(passed, Object.keys(catalog).length)
} finally {
  await browser.close()
  await server.close()
}
