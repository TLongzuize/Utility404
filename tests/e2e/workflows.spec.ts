import { fillField } from './input'
import { BlobReader, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { expect, test } from '@playwright/test'
import { raster } from './fixtures'

const savedWorkflowKey = 'utility404.workflows'
const textWorkflow = (name: string) => ({
  type: 'utility404-workflow',
  version: 1,
  name,
  steps: [{ tool: 'json-to-csv', options: {} }],
})

test('R2-02 Privacy Center deletion syncs across tabs without changing the active draft', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  const deleted = textWorkflow('Previously saved')
  await page.goto('/#/workflows')
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify([value])), {
    key: savedWorkflowKey,
    value: deleted,
  })
  await page.reload()
  const saved = page.getByRole('button', { name: deleted.name, exact: true })
  await saved.click()
  await expect(page.getByLabel('Workflow name')).toHaveValue(deleted.name)

  await other.goto('/#/privacy')
  await other.getByRole('button', { name: 'Delete saved workflows' }).click()
  await other.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect(other.getByText(/Saved definitions \(0\)/)).toBeVisible()
  await expect(saved).toHaveCount(0)
  await expect(page.getByLabel('Workflow name')).toHaveValue(deleted.name)

  const replacement = textWorkflow('Replacement draft')
  await fillField(page.getByLabel('Workflow name'), replacement.name)
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(other.getByText(/Saved definitions \(1\)/)).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: replacement.name, exact: true })).toBeVisible()
  await expect(saved).toHaveCount(0)
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)).toEqual([
    replacement,
  ])
})

test('R2-02 different tabs retain both saves even before a storage event is delivered', async ({
  page,
  context,
}) => {
  const other = await context.newPage()
  // Delay the second tab's notification to exercise a save from an out-of-date list.
  await other.addInitScript(() =>
    window.addEventListener('storage', (event) => event.stopImmediatePropagation(), { capture: true }),
  )
  const definitions = [textWorkflow('First tab'), textWorkflow('Second tab')]
  for (const [index, tab] of [page, other].entries()) {
    await tab.goto('/#/workflows')
    await tab.getByLabel('Import workflow file').setInputFiles({
      name: 'workflow.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(definitions[index])),
    })
    await expect(tab.getByLabel('Workflow name')).toHaveValue(definitions[index].name)
  }
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(page.getByRole('button', { name: definitions[0].name, exact: true })).toBeVisible()
  await other.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(page.getByRole('button', { name: definitions[1].name, exact: true })).toBeVisible()
  await other.reload()
  for (const definition of definitions)
    await expect(other.getByRole('button', { name: definition.name, exact: true })).toBeVisible()
  expect(await other.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)).toEqual(
    definitions,
  )
})

for (const locks of [true, false]) {
  test(
    'simultaneous workflow saves retain both v1 definitions ' +
      (locks ? 'with Web Locks' : 'without Web Locks'),
    async ({ page, context }) => {
      if (!locks)
        await context.addInitScript(() => {
          Reflect.deleteProperty(Navigator.prototype, 'locks')
        })
      const tabs = [page, await context.newPage()]
      const definitions = [textWorkflow('Đơn hàng'), textWorkflow('Hóa đơn')]
      await Promise.all(
        tabs.map(async (tab, i) => {
          await tab.goto('/#/workflows')
          await tab.getByLabel('Import workflow file').setInputFiles({
            name: 'workflow.json',
            mimeType: 'application/json',
            buffer: Buffer.from(JSON.stringify(definitions[i])),
          })
          await expect(tab.getByLabel('Workflow name')).toHaveValue(definitions[i].name)
        }),
      )
      const when = Date.now() + 350
      await Promise.all(
        tabs.map((tab) =>
          tab.getByRole('button', { name: 'Save workflow locally' }).evaluate(async (button, when) => {
            await new Promise((resolve) => setTimeout(resolve, Math.max(when - Date.now(), 0)))
            if (!(button instanceof HTMLButtonElement)) throw Error('Missing save button')
            button.click()
          }, when),
        ),
      )
      for (const tab of tabs) {
        await expect(tab.getByText('Workflow definition saved locally.', { exact: true })).toBeVisible()
        for (const { name } of definitions)
          await expect(tab.getByRole('button', { name, exact: true })).toBeVisible()
      }
      await page.reload()
      const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)
      expect(saved).toHaveLength(2)
      expect(saved).toEqual(expect.arrayContaining(definitions))
    },
  )
}

test('workflow revision quota failure rolls back the v1 array and permits retry', async ({ page }) => {
  const before = textWorkflow('Existing')
  const next = textWorkflow('New')
  await page.goto('/#/workflows')
  await page.evaluate(
    ({ key, before }) => {
      localStorage.setItem(key, JSON.stringify([before]))
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function (name, value) {
        if (this === localStorage && name === 'utility404.revision.' + key) {
          Storage.prototype.setItem = set
          throw new DOMException('Test quota', 'QuotaExceededError')
        }
        return set.call(this, name, value)
      }
    },
    { key: savedWorkflowKey, before },
  )
  await page.getByLabel('Import workflow file').setInputFiles({
    name: 'workflow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(next)),
  })
  await expect(page.getByLabel('Workflow name')).toHaveValue(next.name)
  const save = page.getByRole('button', { name: 'Save workflow locally' })
  const stored = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Could not save changes')
  expect(await stored()).toEqual([before])
  await save.click()
  await expect(page.getByText('Workflow definition saved locally.', { exact: true })).toBeVisible()
  expect(await stored()).toEqual([before, next])
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('imports a declared workflow, runs its file steps and downloads a valid PDF', async ({ page }) => {
  const json = {
    type: 'utility404-workflow',
    version: 1,
    name: 'Resize then PDF',
    steps: [
      { tool: 'image-resize', options: { width: '8', height: '8' } },
      { tool: 'image-to-pdf', options: { paper: 'letter' } },
    ],
  }
  await page.goto('/#/workflows')
  await page.getByLabel('Import workflow file').setInputFiles({
    name: 'workflow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(json)),
  })
  await expect(page.getByLabel('Workflow name')).toHaveValue('Resize then PDF')
  const definitionDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  expect(JSON.parse(await readFile((await (await definitionDownload).path())!, 'utf8'))).toEqual(json)
  await page.getByLabel('Choose workflow files').setInputFiles([raster(), raster('second.png')])
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download images.pdf' }).click()
  const bytes = await readFile((await (await pending).path())!)
  const pdf = await PDFDocument.load(bytes)
  expect(pdf.getPageCount()).toBe(2)
  expect(pdf.getPage(0).getWidth()).toBe(612)
})

test('workflow order is validated, and text presets run after correction', async ({ page }) => {
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Format JSON and export CSV', exact: true }).click()
  await page.getByRole('button', { name: 'Move step 2 up' }).click()
  await expect(page.getByRole('button', { name: 'Run workflow', exact: true })).toBeDisabled()
  await expect(page.getByText(/cannot accept the output/)).toBeVisible()
  await page.getByRole('button', { name: 'Move step 2 up' }).click()
  await fillField(page.getByLabel('Workflow input text'), '[{"tool":"JSON","local":true}]')
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue('tool,local\nJSON,true')
})

test('U404-003 catches the audit PDF chain before a job and runs the corrected PDF chain', async ({
  page,
}) => {
  const definition = {
    type: 'utility404-workflow',
    version: 1,
    name: 'Audit PDF',
    steps: [
      { tool: 'image-to-pdf', options: { paper: 'letter' } },
      { tool: 'merge-pdf', options: {} },
      { tool: 'extract-pdf-pages', options: { pages: '2' } },
    ],
  }
  await page.goto('/#/workflows')
  await page.getByLabel('Import workflow file').setInputFiles({
    name: 'audit-workflow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(definition)),
  })
  await page.getByLabel('Choose workflow files').setInputFiles([raster(), raster('second.png')])
  await expect(page.locator('.workflow-step-invalid')).toContainText('Merge PDF')
  await expect(page.getByText(/Step 2 \(Merge PDF\) needs at least 2 files/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Run workflow', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Remove step 2' }).click()
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download images-extracted.pdf' }).click()
  const result = await PDFDocument.load(await readFile((await (await pending).path())!))
  expect(result.getPageCount()).toBe(1)
  expect(result.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
})

test('U404-003 audit image, audio and archive chains preserve expected outputs', async ({ page }) => {
  type Definition = { tool: string; options: Record<string, string> }[]
  type InputFile = { name: string; mimeType: string; buffer: Buffer }
  const fixture = async (name: string, mimeType: string) => ({
    name,
    mimeType,
    buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)),
  })
  const run = async (name: string, steps: Definition, files: InputFile[], output: string) => {
    await page.goto('/#/workflows')
    await page.getByLabel('Import workflow file').setInputFiles({
      name: 'audit-workflow.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ type: 'utility404-workflow', version: 1, name, steps })),
    })
    await expect(page.getByLabel('Workflow name')).toHaveValue(name)
    await page.getByLabel('Choose workflow files').setInputFiles(files)
    await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: `Download ${output}`, exact: true }).click()
    return readFile((await (await pending).path())!)
  }
  const unzip = async (bytes: Buffer<ArrayBuffer>) => {
    const reader = new ZipReader(new BlobReader(new Blob([bytes])))
    try {
      const result = []
      for (const entry of await reader.getEntries()) {
        if (!entry.directory)
          result.push({
            name: entry.filename,
            bytes: Buffer.from(await entry.getData(new Uint8ArrayWriter(), { checkSignature: true })),
          })
      }
      return result
    } finally {
      await reader.close()
    }
  }
  await page.goto('/')
  const imageFormat = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(1, 1)
    canvas.getContext('2d')!.fillRect(0, 0, 1, 1)
    return (await canvas.convertToBlob({ type: 'image/webp' })).type === 'image/webp' ? 'webp' : 'png'
  })
  test.info().annotations.push({
    type: 'codec',
    description: `Workflow image pipeline exported ${imageFormat.toUpperCase()}`,
  })
  const images = await run(
    'Audit images',
    [
      { tool: 'image-resize', options: { width: '12', height: '8' } },
      { tool: 'image-strip', options: {} },
      { tool: 'image-convert', options: { format: imageFormat } },
      { tool: 'zip-create', options: {} },
    ],
    [await fixture('audit-red-alpha.png', 'image/png'), await fixture('audit-green.webp', 'image/webp')],
    'archive.zip',
  )
  const imageEntries = await unzip(images)
  expect(imageEntries.map((entry) => entry.name)).toEqual(
    ['audit-red-alpha', 'audit-green'].map((name) => `${name}-resize-strip-convert.${imageFormat}`),
  )
  for (const { bytes } of imageEntries) {
    expect(bytes.subarray(0, 4).toString('hex')).toBe(imageFormat === 'webp' ? '52494646' : '89504e47')
  }

  const wav = await run(
    'Audit audio',
    [
      { tool: 'audio-cut', options: { start: '0.25', end: '0.75' } },
      { tool: 'audio-normalize', options: { peak: '-6' } },
      { tool: 'audio-channels', options: { channels: 'stereo' } },
    ],
    [await fixture('audit-tone.wav', 'audio/wav')],
    'audit-tone-cut-normalize-channels.wav',
  )
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  expect(wav.readUInt16LE(22)).toBe(2)
  expect(wav.readUInt32LE(24)).toBe(16000)
  expect(wav.readUInt32LE(40)).toBe(32000)
  let peak = 0
  for (let offset = 44; offset < wav.length; offset += 2)
    peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)))
  expect(peak).toBeGreaterThan(16000)
  expect(peak).toBeLessThan(16500)

  const payloads = ['Audit Ứ₀', 'b', '']
  const archive = await run(
    'Audit archive',
    [
      { tool: 'file-rename', options: { base: 'audit' } },
      { tool: 'zip-create', options: {} },
    ],
    payloads.map((text, index) => ({
      name: `source-${index}.txt`,
      mimeType: 'text/plain',
      buffer: Buffer.from(text),
    })),
    'archive.zip',
  )
  const entries = await unzip(archive)
  expect(entries.map((entry) => entry.name)).toEqual(['audit-1.txt', 'audit-2.txt', 'audit-3.txt'])
  expect(entries.map((entry) => entry.bytes.toString('utf8'))).toEqual(payloads)
})

test('PNG hides lossy quality in a workflow and keeps valid values across saves', async ({ page }) => {
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Resize images and make a PDF', exact: true }).click()
  const format = page.getByRole('combobox', { name: 'Output format', exact: true })
  const quality = page.getByLabel('JPEG / WebP quality (%)')
  await expect(format).toHaveValue('png')
  await expect(quality).toHaveCount(0)
  await format.selectOption('webp')
  await fillField(quality, '67')
  await format.selectOption('png')
  await expect(quality).toHaveCount(0)
  await fillField(page.getByLabel('Workflow name'), 'PNG settings')
  const save = page.getByRole('button', { name: 'Save workflow locally' })
  await save.click()
  const saved = page.getByRole('button', { name: 'PNG settings', exact: true })
  await expect(saved).toBeVisible()
  await page.reload()
  await saved.click()
  await expect(quality).toHaveCount(0)
  await format.selectOption('jpeg')
  await expect(quality).toHaveValue('67')
  await fillField(quality, '101')
  await format.selectOption('png')
  await fillField(page.getByLabel('Workflow name'), 'Valid PNG')
  await save.click()
  await expect(page.getByRole('button', { name: 'Valid PNG', exact: true })).toBeVisible()
})

for (const action of ['save', 'delete']) {
  test('stale workflow ' + action + ' leaves the newer definition intact', async ({ page, context }) => {
    const original = textWorkflow('Hồ sơ')
    const replacement = { ...original, steps: [{ tool: 'json-minifier', options: {} }] }
    await page.goto('/#/workflows')
    await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify([value])), {
      key: savedWorkflowKey,
      value: original,
    })
    await page.reload()
    await page.getByRole('button', { name: original.name, exact: true }).click()
    if (action === 'delete')
      await page.getByRole('button', { name: 'Delete workflow ' + original.name }).click()

    const other = await context.newPage()
    await other.goto('/#/workflows')
    await other.getByLabel('Import workflow file').setInputFiles({
      name: 'workflow.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(replacement)),
    })
    await expect(other.getByLabel('Workflow name')).toHaveValue(original.name)
    await other.getByRole('button', { name: 'Save workflow locally' }).click()
    await expect(other.getByText('Workflow definition saved locally.', { exact: true })).toBeVisible()
    const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)
    await expect.poll(read).toEqual([replacement])
    await page.bringToFront()
    if (action === 'delete') await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
    else await page.getByRole('button', { name: 'Save workflow locally' }).click()
    const alert = page.getByRole('alert')
    if (action === 'delete')
      await expect
        .poll(async () => (await alert.isVisible()) || !(await page.getByRole('dialog').isVisible()))
        .toBe(true)
    else
      await expect(
        alert.or(page.getByText('Workflow definition saved locally.', { exact: true })),
      ).toBeVisible()
    expect(await read()).toEqual([replacement])
    await expect(alert).toContainText('changed')
    if (action === 'delete') await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByLabel('Workflow name')).toHaveValue(original.name)
    await fillField(page.getByLabel('Workflow name'), 'Copy')
    await page.getByRole('button', { name: 'Save workflow locally' }).click()
    await expect.poll(read).toEqual([replacement, textWorkflow('Copy')])
  })
}

test('an erased revision database does not lock out existing workflows', async ({ page }) => {
  const initial = textWorkflow('First')
  await page.goto('/#/extensions')
  await page.locator('article').filter({ hasText: 'Clean list' }).getByText('Review permissions').click()
  await page.getByText('Approve and install').click()
  await expect(page.getByText('Open extension')).toBeVisible()
  await page.goto('/#/workflows')
  await page.getByLabel('Import workflow file').setInputFiles({
    name: 'workflow.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(initial)),
  })
  await expect(page.getByLabel('Workflow name')).toHaveValue(initial.name)
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(page.getByText('Workflow definition saved locally.', { exact: true })).toBeVisible()
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const drop = indexedDB.deleteDatabase('utility404-local-guard')
        drop.onsuccess = () => resolve()
        drop.onerror = () => reject(drop.error)
      }),
  )
  await page.reload()
  await page.getByRole('button', { name: initial.name, exact: true }).click()
  await fillField(page.getByLabel('Workflow name'), 'Second')
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(
    page.getByRole('alert').or(page.getByText('Workflow definition saved locally.', { exact: true })),
  ).toBeVisible()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), savedWorkflowKey)).toEqual([
    initial,
    textWorkflow('Second'),
  ])

  const revisions = await page.evaluate(
    () =>
      new Promise<string[]>((resolve, reject) => {
        const open = indexedDB.open('utility404-local-guard')
        open.onsuccess = () => {
          const db = open.result
          const all = db.transaction('revision').objectStore('revision').getAll()
          all.onsuccess = () => {
            db.close()
            resolve(all.result)
          }
          all.onerror = () => reject(all.error)
        }
        open.onerror = () => reject(open.error)
      }),
  )
  expect(revisions).toHaveLength(2)
  for (const value of revisions) expect(value).toMatch(/^\d{1,10}(?:-\d{1,10}){3}$/)
  await page.goto('/#/extensions')
  await page.getByRole('button', { name: 'Disable', exact: true }).click()
  await expect(page.getByText('Enable text access')).toBeVisible()
})

test('cancel and retry OCR workflow, retaining a blank page warning through word counting', async ({
  page,
}) => {
  test.setTimeout(60000)
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Read scans and count words', exact: true }).click()
  const blank = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1])
  const image = await readFile('tests/fixtures/ocr-eng.png')
  await page.getByLabel('Choose workflow files').setInputFiles([
    { name: 'trống.png', mimeType: 'image/png', buffer: Buffer.from(blank, 'base64') },
    { name: 'one.png', mimeType: 'image/png', buffer: image },
    { name: 'two.png', mimeType: 'image/png', buffer: image },
  ])
  const run = page.getByRole('button', { name: 'Run workflow', exact: true })
  await run.click()
  await page.getByRole('button', { name: 'Cancel workflow', exact: true }).click()
  await expect(page.getByText('Workflow canceled.', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Workflow result text')).toHaveCount(0)
  await run.click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue(/^the\t4\nquick\t2/, { timeout: 30000 })
  await expect(page.getByText(/^Low OCR confidence/)).toBeVisible()
})
