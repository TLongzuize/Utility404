import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { png } from './fixtures'

test('creates a scannable QR PNG and reads exact UTF-8 text', async ({ page }) => {
  await page.goto('/#/tool/qr-generator')
  await fillField(page.getByLabel('QR content'), 'Utility404 — tiếng Việt')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download qr-code.png' }).click()
  const file = await readFile((await (await pending).path())!)
  expect(file.subarray(0, 8)).toEqual(png.subarray(0, 8))
  await page.goto('/#/tool/qr-reader')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'qr-code.png', mimeType: 'image/png', buffer: file })
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Utility404 — tiếng Việt')
})

test('Markdown renders content locally and excludes network-capable elements', async ({ page }) => {
  const external: string[] = []
  page.context().on('request', (request) => {
    if (new URL(request.url()).origin !== e2eOrigin) external.push(request.url())
  })
  await page.goto('/#/tool/markdown-preview')
  await fillField(
    page.getByLabel('Markdown source'),
    '# Local notes\n\n![Demo](https://example.invalid/pixel.png)\n\n[Link](https://example.invalid/)\n\n**A safe preview**',
  )
  await page.getByRole('button', { name: 'Run tool' }).click()
  const preview = page.getByLabel('Markdown preview')
  await expect(preview.getByRole('heading', { name: 'Local notes' })).toBeVisible()
  await expect(preview.getByText('A safe preview')).toBeVisible()
  await expect(preview.locator('a,img')).toHaveCount(0)
  expect(external).toEqual([])
})

test('JSON tree expands with keyboard access and preserves exact numeric data', async ({ page }) => {
  await page.goto('/#/tool/json-tree')
  await fillField(page.getByLabel('JSON input'), '{"object":{"size":9007199254740993}}')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const object = page.getByRole('button', { name: /object/ })
  await object.focus()
  await object.press('Enter')
  await expect(page.getByText('9007199254740993', { exact: true })).toBeVisible()
})

test('R2-03 exact CSV download bytes for numeric tokens and protected multiline text in both entry points', async ({
  page,
}) => {
  const input = String.raw`[{"n":0.123456789012345678901,"=heading, \"quoted\"\ncontinued":"+cell, \"quoted\"\r\ncontinued"},{"n":1e-400},{"n":-12.3400},{"n":9007199254740993},{"n":"0001"},{"n":18}]`
  const expected = `n,"'=heading, ""quoted""\ncontinued"\r\n0.123456789012345678901,"'+cell, ""quoted""\r\ncontinued"\r\n1e-400,\r\n-12.3400,\r\n9007199254740993,\r\n0001,\r\n18,`
  await page.goto('/#/tool/json-to-csv')
  await fillField(page.getByLabel('JSON input'), input)
  await page.getByRole('button', { name: 'Run tool' }).click()
  let download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  expect(await readFile((await (await download).path())!, 'utf8')).toBe(expected)
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Format JSON and export CSV', exact: true }).click()
  await fillField(page.getByLabel('Workflow input text'), input)
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download result' }).click()
  expect(await readFile((await (await download).path())!, 'utf8')).toBe(expected)
})

test('one-column CSV download keeps empty rows and spreadsheet imports preserve Vietnamese text', async ({
  page,
}) => {
  await page.goto('/#/tool/json-to-csv')
  await fillField(page.getByLabel('JSON input'), '[{"Tên":"Hà Nội"},{"Tên":""},{"Tên":null}]')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  const csv = await readFile((await (await download).path())!, 'utf8')
  expect(csv).toBe('Tên\r\nHà Nội\r\n""\r\n""')
  await page.goto('/#/tool/csv-to-json')
  await fillField(page.getByLabel('CSV input'), csv)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const output = page.getByLabel('Result text')
  await expect(output).toHaveValue(JSON.stringify([{ Tên: 'Hà Nội' }, { Tên: '' }, { Tên: '' }], null, 2))
  await fillField(page.getByLabel('CSV input'), 'sep=;\nMã;Tỉnh\n01;Đà Nẵng')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(output).toHaveValue(JSON.stringify([{ Mã: '01', Tỉnh: 'Đà Nẵng' }], null, 2))
})

test('fractional Unix seconds retain the final millisecond', async ({ page }) => {
  await page.goto('/#/tool/unix-timestamp')
  await fillField(page.getByLabel('Timestamp or ISO date'), '1075593600.001')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('2004-02-01T00:00:00.001Z')
})
