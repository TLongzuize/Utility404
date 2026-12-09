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
  await page.getByRole('button', { name: 'Format JSON and export CSV' }).click()
  await page.getByRole('button', { name: 'Move step 2 up' }).click()
  await expect(page.getByRole('button', { name: 'Run workflow', exact: true })).toBeDisabled()
  await expect(page.getByText(/cannot accept the output/)).toBeVisible()
  await page.getByRole('button', { name: 'Move step 2 up' }).click()
  await page.getByLabel('Workflow input text').fill('[{"tool":"JSON","local":true}]')
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue('tool,local\nJSON,true')
})
