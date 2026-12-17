import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('AES-GCM files restore exact bytes without saving or uploading a passphrase', async ({ page }) => {
  const external: string[] = []
  page.context().on('request', (request) => {
    const url = new URL(request.url())
    // WebKit reports local Blob reads as requests as well as network traffic.
    if (url.origin !== e2eOrigin || request.method() !== 'GET' || request.postData() || url.search)
      external.push(request.url())
  })
  const secret = 'test passphrase 1967'
  const plaintext = Buffer.from('Synthetic binary bytes\0\u0001')
  await page.goto('/#/tool/file-encrypt')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'bytes.bin', mimeType: 'application/octet-stream', buffer: plaintext })
  await fillField(page.getByLabel('Passphrase', { exact: true }), secret)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const encryptedPending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download bytes.bin.u404' }).click()
  const encrypted = await readFile((await (await encryptedPending).path())!)
  expect(encrypted.toString('ascii', 0, 8)).toBe('U404AES1')
  expect(encrypted.includes(plaintext)).toBe(false)
  await page.goto('/#/tool/file-decrypt')
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'bytes.bin.u404', mimeType: 'application/octet-stream', buffer: encrypted })
  await fillField(page.getByLabel('Passphrase', { exact: true }), 'incorrect')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toContainText('authenticate')
  await fillField(page.getByLabel('Passphrase', { exact: true }), secret)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const clearPending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download bytes.bin' }).click()
  expect(await readFile((await (await clearPending).path())!)).toEqual(plaintext)
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain(secret)
  expect(external).toEqual([])
})
