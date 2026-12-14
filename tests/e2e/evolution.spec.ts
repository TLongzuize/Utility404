import { origin as e2eOrigin } from './origin'
import { test, expect } from '@playwright/test'
import { pack } from '../../sdk'
import { readFileSync } from 'node:fs'
const clean = JSON.parse(readFileSync('sdk/examples/forge404.clean-list.json', 'utf8'))

test.use({ serviceWorkers: 'allow' })
test('official extension, explicit review, offline execution, update, rollback and removal', async ({
  page,
  context,
}) => {
  const unexpected: string[] = []
  context.on('request', (r) => {
    if (
      r.url().startsWith('http') &&
      (!r.url().startsWith(e2eOrigin + '/') || r.method() !== 'GET' || r.url().includes('private-value'))
    )
      unexpected.push(r.method())
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/#/extensions')
  await page.locator('article').filter({ hasText: 'Clean list' }).getByText('Review permissions').click()
  await expect(page.getByText(/No file, clipboard/)).toBeVisible()
  await expect(button('Open extension')).toHaveCount(0)
  await button('Approve and install').click()
  await expect(button('Open extension')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await context.setOffline(true)
  await page.reload()
  await button('Open extension').click()
  await page.getByLabel('Input text').fill('private-value\na\n\na')
  await button('Run extension').click()
  await expect(page.getByLabel('Result text')).toHaveValue('a\nprivate-value')
  await button('Disable').click()
  await expect(page.getByLabel('Input text')).toHaveCount(0)
  const file = page.locator('.extensions input[type=file]')
  const load = (data: string) =>
    file.setInputFiles({ name: 'new.u404plugin', mimeType: 'application/json', buffer: Buffer.from(data) })
  await load('bad')
  await expect(page.getByRole('alert')).toContainText('Invalid extension package')
  await load(JSON.stringify(await pack({ ...clean, version: '1.0.1' })))
  await button('Approve update').click()
  await button('Restore previous version · 1.0.0').click()
  await button('Enable text access').click()
  await expect(button('Open extension')).toBeVisible()
  await button('Uninstall').click()
  await expect(button('Open extension')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(/No extensions installed/)).toBeVisible()
  expect(unexpected).toEqual([])
})
test('workspace filters selection and workflow editing duplicates only the draft', async ({ page }) => {
  await page.goto('/#/workspace')
  await page
    .getByLabel('Add files from device')
    .setInputFiles(['tests/fixtures/ocr-eng.png', 'tests/fixtures/ocr-vie.png'])
  await page.getByLabel('Sort files').selectOption('name')
  await expect(page.locator('.file-description strong').first()).toHaveText('ocr-eng.png')
  await page.getByLabel('Search file names').fill('VIE')
  await page.getByRole('button', { name: 'Select all files' }).click()
  await expect(page.getByRole('checkbox', { name: 'Select ocr-vie.png' })).toBeChecked()
  await page.getByLabel('Search file names').clear()
  await expect(page.getByRole('checkbox', { name: 'Select ocr-vie.png' })).not.toBeChecked()
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Format JSON and export CSV', exact: true }).click()
  await page.getByRole('button', { name: 'Duplicate step 1', exact: true }).click()
  await expect(page.locator('.workflow-step')).toHaveCount(3)
  await page.getByLabel('Find a step').fill('slug')
  await page.getByLabel('Choose a step').selectOption('slug-maker')
})
test('OCR workflow requires a fresh extension action, revocation in another tab removes access', async ({
  page,
  context,
}) => {
  await page.goto('/#/extensions')
  await page.locator('article').filter({ hasText: 'Clean list' }).getByText('Review permissions').click()
  await page.getByText('Approve and install').click()
  await expect(page.getByText('Open extension')).toBeVisible()
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Read scans and count words', exact: true }).click()
  await page
    .getByLabel('Choose workflow files')
    .setInputFiles(['tests/fixtures/ocr-eng.png', 'tests/fixtures/ocr-eng.png'])
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue(/^the\t4\nquick\t2/, { timeout: 15000 })
  await page.getByText('Use this result with an extension').click()
  await page.getByLabel('Choose an enabled extension').selectOption({ index: 1 })
  await expect(page.getByLabel('Result text', { exact: true })).toHaveCount(0)
  await page.getByText('Allow this extension to read this result once').click()
  await expect(page.getByLabel('Result text', { exact: true })).toHaveValue(/^brown\t2\ndog\t2/)
  const other = await context.newPage()
  await other.goto('/#/extensions')
  await other.getByRole('button', { name: 'Disable', exact: true }).click()
  await expect(page.getByText('Use this result with an extension')).toHaveCount(0)
  await expect(page.getByLabel('Workflow result text')).toHaveValue(/^the\t4/)
})

test('two tabs cannot approve conflicting replacements from one reviewed extension snapshot', async ({
  page,
  context,
}) => {
  await page.goto('/#/extensions')
  await page.locator('article').filter({ hasText: 'Clean list' }).getByText('Review permissions').click()
  await page.getByText('Approve and install').click()
  await expect(page.getByText('Open extension')).toBeVisible()
  const other = await context.newPage()
  await other.goto('/#/extensions')
  await expect(other.getByText('Open extension')).toBeVisible()
  const key = 'utility404.extension.v1.' + clean.id
  for (const [tab, version] of [
    [page, '1.0.1'],
    [other, '1.0.2'],
  ] as const) {
    await tab.locator('.extensions input[type=file]').setInputFiles({
      name: 'new.u404plugin',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(await pack({ ...clean, version }))),
    })
    await expect(tab.getByText('Approve update')).toBeVisible()
  }
  // Hold the coordinator until both clients have requested the same origin lock.
  await page.evaluate(
    (key) =>
      new Promise<void>((ready) => {
        void navigator.locks.request(
          key,
          () =>
            new Promise<void>((release) => {
              window.addEventListener('release-test', () => release(), { once: true })
              ready()
            }),
        )
      }),
    key,
  )
  try {
    for (const [i, tab] of [page, other].entries()) {
      await tab.getByRole('button', { name: 'Approve update' }).click()
      await expect
        .poll(() =>
          page.evaluate(
            async (key) => (await navigator.locks.query()).pending?.filter((l) => l.name === key).length,
            key,
          ),
        )
        .toBe(i + 1)
    }
  } finally {
    await page.evaluate(() => {
      window.dispatchEvent(new Event('release-test'))
    })
  }
  for (const tab of [page, other]) {
    await expect(tab.locator('article').filter({ hasText: 'Clean list' }).first()).toContainText('1.0.1')
    await tab.reload()
    await expect(tab.getByText('Restore previous version · 1.0.0')).toBeVisible()
    const record = await tab.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)
    expect(record.active.definition.version).toBe('1.0.1')
    expect(record.previous.definition.version).toBe('1.0.0')
  }
})

test('cold Vietnamese favorites, recent tools, and default workflow name are localized', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('utility404.language', 'vi'))
  await page.goto('/#/favorites')
  await expect(page.getByText('Các công cụ bạn đã đánh dấu sao.')).toBeVisible()
  await page.goto('/#/recent')
  await expect(page.getByText('Mở lại công cụ bạn vừa sử dụng.')).toBeVisible()
  await page.goto('/#/workflows')
  await page.reload()
  await expect(page.getByLabel('Tên quy trình', { exact: true })).toHaveValue('Quy trình chưa đặt tên')
})
