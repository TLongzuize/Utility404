import { BlobReader, Uint8ArrayWriter, ZipReader } from '@zip.js/zip.js'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { expect, test } from '@playwright/test'
import { raster } from './fixtures'

test('imports a declared workflow, runs its file steps and downloads a valid PDF', async ({ page }) => {
  const json = { type: 'utility404-workflow', version: 1, name: 'Resize then PDF', steps: [
    { tool: 'image-resize', options: { width: '8', height: '8' } },
    { tool: 'image-to-pdf', options: { paper: 'letter' } },
  ] }
  await page.goto('/#/workflows')
  await page.getByLabel('Import workflow file').setInputFiles({ name: 'workflow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) })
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
  await page.getByLabel('Workflow input text').fill('[{"tool":"JSON","local":true}]')
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue('tool,local\nJSON,true')
})

test('U404-003 catches the audit PDF chain before a job and runs the corrected PDF chain', async ({ page }) => {
  const definition = { type: 'utility404-workflow', version: 1, name: 'Audit PDF', steps: [
    { tool: 'image-to-pdf', options: { paper: 'letter' } },
    { tool: 'merge-pdf', options: {} },
    { tool: 'extract-pdf-pages', options: { pages: '2' } },
  ] }
  await page.goto('/#/workflows')
  await page.getByLabel('Import workflow file').setInputFiles({ name: 'audit-workflow.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(definition)) })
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
  const fixture = async (name: string, mimeType: string) => ({ name, mimeType, buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)) })
  const run = async (name: string, steps: Definition, files: InputFile[], output: string) => {
    await page.goto('/#/workflows')
    await page.getByLabel('Import workflow file').setInputFiles({
      name: 'audit-workflow.json', mimeType: 'application/json',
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
        if (!entry.directory) result.push({ name: entry.filename, bytes: Buffer.from(await entry.getData(new Uint8ArrayWriter(), { checkSignature: true })) })
      }
      return result
    } finally { await reader.close() }
  }
  await page.goto('/')
  const imageFormat = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(1, 1)
    canvas.getContext('2d')!.fillRect(0, 0, 1, 1)
    return (await canvas.convertToBlob({ type: 'image/webp' })).type === 'image/webp' ? 'webp' : 'png'
  })
  test.info().annotations.push({ type: 'codec', description: `Workflow image pipeline exported ${imageFormat.toUpperCase()}` })
  const images = await run('Audit images', [
    { tool: 'image-resize', options: { width: '12', height: '8' } },
    { tool: 'image-strip', options: {} },
    { tool: 'image-convert', options: { format: imageFormat } },
    { tool: 'zip-create', options: {} },
  ], [await fixture('audit-red-alpha.png', 'image/png'), await fixture('audit-green.webp', 'image/webp')], 'archive.zip')
  const imageEntries = await unzip(images)
  expect(imageEntries.map(entry => entry.name)).toEqual(['audit-red-alpha', 'audit-green'].map(name => `${name}-resize-strip-convert.${imageFormat}`))
  for (const { bytes } of imageEntries) {
    expect(bytes.subarray(0, 4).toString('hex')).toBe(imageFormat === 'webp' ? '52494646' : '89504e47')
  }

  const wav = await run('Audit audio', [
    { tool: 'audio-cut', options: { start: '0.25', end: '0.75' } },
    { tool: 'audio-normalize', options: { peak: '-6' } },
    { tool: 'audio-channels', options: { channels: 'stereo' } },
  ], [await fixture('audit-tone.wav', 'audio/wav')], 'audit-tone-cut-normalize-channels.wav')
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  expect(wav.readUInt16LE(22)).toBe(2)
  expect(wav.readUInt32LE(24)).toBe(16000)
  expect(wav.readUInt32LE(40)).toBe(32000)
  let peak = 0
  for (let offset = 44; offset < wav.length; offset += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)))
  expect(peak).toBeGreaterThan(16000)
  expect(peak).toBeLessThan(16500)

  const payloads = ['Audit Ứ₀', 'b', '']
  const archive = await run('Audit archive', [{ tool: 'file-rename', options: { base: 'audit' } }, { tool: 'zip-create', options: {} }],
    payloads.map((text, index) => ({ name: `source-${index}.txt`, mimeType: 'text/plain', buffer: Buffer.from(text) })), 'archive.zip')
  const entries = await unzip(archive)
  expect(entries.map(entry => entry.name)).toEqual(['audit-1.txt', 'audit-2.txt', 'audit-3.txt'])
  expect(entries.map(entry => entry.bytes.toString('utf8'))).toEqual(payloads)
})
