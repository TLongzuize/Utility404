import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { test, expect, type Page } from '@playwright/test'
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
  await fillField(page.getByLabel('Input text'), 'private-value\na\n\na')
  await button('Run extension').click()
  await expect(page.getByLabel('Result text')).toHaveValue('a\nprivate-value')
  await button('Disable').click()
  // Closing the input is immediate. Wait for the committed state before approving another write.
  await expect(button('Enable text access')).toBeVisible({ timeout: 10_000 })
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
  await fillField(page.getByLabel('Search file names'), 'VIE')
  await page.getByRole('button', { name: 'Select all files' }).click()
  await expect(page.getByRole('checkbox', { name: 'Select ocr-vie.png' })).toBeChecked()
  await page.getByLabel('Search file names').clear()
  await expect(page.getByRole('checkbox', { name: 'Select ocr-vie.png' })).not.toBeChecked()
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Format JSON and export CSV', exact: true }).click()
  await page.getByRole('button', { name: 'Duplicate step 1', exact: true }).click()
  await expect(page.locator('.workflow-step')).toHaveCount(3)
  await fillField(page.getByLabel('Find a step'), 'slug')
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

async function prepareUpdates(page: Page) {
  const context = page.context()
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
  // Count writes by both renderer processes, not just the final stored value.
  for (const tab of [page, other]) {
    await tab.evaluate((key) => {
      const save = Storage.prototype.setItem
      Storage.prototype.setItem = function (id, value) {
        if (this === localStorage && id === key)
          console.info('approved-write', JSON.parse(value).active.definition.version)
        return save.call(this, id, value)
      }
    }, key)
  }
  const writes: string[] = []
  for (const tab of [page, other])
    tab.on('console', (event) => {
      if (event.text().startsWith('approved-write ')) writes.push(event.text())
    })
  return { other, key, writes }
}

test('without Web Locks only one approval of the same extension snapshot commits', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'locks')
  })
  const { other, key, writes } = await prepareUpdates(page)
  const when = Date.now() + 350
  await Promise.all(
    [page, other].map((tab) =>
      tab.getByText('Approve update').evaluate(async (button, t) => {
        if (!(button instanceof HTMLButtonElement)) throw Error('Missing approval button')
        await new Promise((r) => setTimeout(r, Math.max(t - Date.now(), 0)))
        button.click()
      }, when),
    ),
  )
  for (const tab of [page, other]) {
    await expect(tab.getByText('Restore previous version · 1.0.0')).toBeVisible()
    await expect(tab.getByText('Approve update')).toHaveCount(0)
  }
  expect(writes).toHaveLength(1)
  for (const tab of [page, other]) {
    await tab.reload()
    const record = await tab.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
    expect(writes).toEqual(['approved-write ' + record.active.definition.version])
    expect(record.previous.definition.version).toBe('1.0.0')
  }
})

test('two tabs cannot approve conflicting replacements from one reviewed extension snapshot', async ({
  page,
}) => {
  const { other, key, writes } = await prepareUpdates(page)
  // Hold the first approval inside its real critical section.
  await page.evaluate(() => {
    const digest = crypto.subtle.digest.bind(crypto.subtle)
    crypto.subtle.digest = async (...args) => {
      crypto.subtle.digest = digest
      await new Promise<void>((resolve) => {
        window.addEventListener('release-test', () => resolve(), { once: true })
        document.documentElement.dataset.approval = 'held'
      })
      return digest(...args)
    }
  })
  try {
    await page.getByRole('button', { name: 'Approve update' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-approval', 'held')
    expect(
      await other.evaluate(
        async (key) => (await navigator.locks.query()).held?.filter((l) => l.name === key).length,
        key,
      ),
    ).toBe(1)
    await other.getByRole('button', { name: 'Approve update' }).click()
    await expect(other.getByRole('alert')).toContainText('Another update is in progress')
    expect(writes).toEqual([])
    expect(
      await other.evaluate((key) => JSON.parse(localStorage.getItem(key)!).active.definition.version, key),
    ).toBe('1.0.0')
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
  expect(writes).toEqual(['approved-write 1.0.1'])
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
