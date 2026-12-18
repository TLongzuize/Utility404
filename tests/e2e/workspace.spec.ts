import { fillField } from './input'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { expect, test } from '@playwright/test'
import { raster } from './fixtures'

test('transfers an image result to PDF, queues the work and reads the generated PDF', async ({ page }) => {
  await page.goto('/#/tool/image-resize')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(raster())
  await fillField(page.getByLabel('Width (pixels)'), '8')
  await fillField(page.getByLabel('Height (pixels)'), '8')
  await page.getByRole('button', { name: 'Save options', exact: true }).click()
  await fillField(page.getByLabel('Width (pixels)'), '12')
  await page.getByRole('button', { name: 'Apply saved options', exact: true }).click()
  await expect(page.getByLabel('Width (pixels)')).toHaveValue('8')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await page.getByRole('button', { name: 'Save to workspace' }).click()
  await page.goto('/#/workspace')
  await page.getByRole('checkbox', { name: 'Select gradient-resize.png' }).check()
  await page.getByRole('button', { name: 'Send to tool' }).click()
  await page.getByLabel('Destination tool').selectOption('image-to-pdf')
  await page.getByRole('button', { name: 'Open tool' }).click()
  await expect(page.getByRole('heading', { name: 'Image to PDF', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove gradient-resize.png' })).toBeVisible()
  await page.getByRole('button', { name: 'Add to queue' }).click()
  await page.goto('/#/queue')
  await expect(page.getByText('Completed', { exact: false }).last()).toBeVisible()
  await page.getByRole('link', { name: 'View workspace files' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download images.pdf' }).click()
  const bytes = await readFile((await (await pending).path())!)
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
  await page.getByRole('link', { name: 'History', exact: true }).click()
  await expect(page.getByText('Image to PDF', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear processing history' }).click()
  await expect(page.getByRole('heading', { name: 'No processing history' })).toBeVisible()
})

test('temporary files can be undone and only explicit saves survive reload', async ({ page }) => {
  await page.goto('/#/workspace')
  await page.getByLabel('Add files from device').setInputFiles([raster('keep.png'), raster('temporary.png')])
  await page.getByRole('checkbox', { name: 'Select keep.png' }).check()
  await page.getByRole('button', { name: 'Remove selected' }).click()
  await expect(page.getByText('keep.png', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo remove' }).click()
  await expect(page.getByText('keep.png', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await page.getByRole('button', { name: 'Save selected locally' }).click()
  await expect(page.getByText(/Saved locally/)).toBeVisible()
  await page.reload()
  await expect(page.getByText('keep.png', { exact: true })).toBeVisible()
  await expect(page.getByText('temporary.png', { exact: true })).toHaveCount(0)
  await page.goto('/#/privacy')
  await page.getByRole('button', { name: 'Delete saved files' }).click()
  await expect(page.getByRole('dialog')).toContainText('including 1 in this tab')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText(/1 saved locally/)).toBeVisible()
  await page.getByRole('button', { name: 'Delete saved files' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText(/0 saved locally/)).toBeVisible()
  await page.goto('/#/workspace')
  await page.reload()
  await expect(page.getByText('keep.png', { exact: true })).toHaveCount(0)
})

test('U404-018 clearing confirms exact file scopes and queue entries remain separately managed', async ({
  page,
}) => {
  await page.goto('/#/tool/image-resize')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(raster('from-queue.png'))
  await page.getByRole('button', { name: 'Add to queue' }).click()
  await page.goto('/#/queue')
  await expect(page.getByText('Completed', { exact: false }).last()).toBeVisible()
  await page.goto('/#/workspace')
  await expect(page.getByText('from-queue-resize.png', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await page.getByRole('checkbox', { name: 'Select from-queue-resize.png' }).check()
  await page.getByRole('button', { name: 'Save selected locally' }).click()
  await expect(page.getByText(/Saved locally/)).toBeVisible()
  await page.getByLabel('Add files from device').setInputFiles(raster('new.png'))
  const clear = page.getByRole('button', { name: 'Clear all files' })
  const dialog = page.getByRole('dialog')
  await clear.click()
  await expect(dialog).toContainText('1 temporary files and 1 saved copies')
  await expect(dialog).toContainText('Queue inputs')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText('new.png', { exact: true })).toBeVisible()
  await expect(page.getByText('from-queue-resize.png', { exact: true })).toBeVisible()
  await clear.click()
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('new.png', { exact: true })).toHaveCount(0)
  await page.goto('/#/queue')
  await expect(page.getByText('Completed', { exact: false }).last()).toBeVisible()
  await page.getByRole('button', { name: 'Clear finished jobs' }).click()
  await expect(dialog).toContainText('1 finished job entries')
  await dialog.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByRole('heading', { name: 'Queue is empty' })).toBeVisible()
  await page.goto('/#/workspace')
  await page.reload()
  await expect(page.getByText('from-queue-resize.png', { exact: true })).toHaveCount(0)
  await expect(page.getByText('new.png', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Disable saving and delete stored copies' })).toBeVisible()
})

test('workspace revocation in another tab prevents stale saves and keeps temporary bytes', async ({
  page,
  context,
}) => {
  const item = raster('local-only.png')
  await page.goto('/#/workspace')
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await page.getByLabel('Add files from device').setInputFiles(item)
  await page.getByRole('checkbox', { name: 'Select local-only.png' }).check()
  const save = page.getByRole('button', { name: 'Save selected locally' })
  await save.click()
  await expect(page.getByText(/Saved locally/)).toBeVisible()
  const other = await context.newPage()
  await other.goto('/#/workspace')
  await expect(other.getByText('local-only.png', { exact: true })).toBeVisible()
  await other.getByRole('button', { name: 'Disable saving and delete stored copies' }).click()
  await other.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  await expect(other.getByRole('button', { name: 'Enable file saving' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Enable file saving' })).toBeVisible()
  await expect(save).toHaveCount(0)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download local-only.png' }).click(),
  ])
  expect(await readFile((await file.path())!)).toEqual(item.buffer)
  await page.reload()
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await expect(page.getByRole('button', { name: 'Disable saving and delete stored copies' })).toBeVisible()
  await expect(page.getByText('local-only.png', { exact: true })).toHaveCount(0)
})

test('without Web Locks revocation wins over a save waiting for IndexedDB', async ({ context, page }) => {
  await context.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'locks')
  })
  await page.goto('/#/workspace')
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await page.getByLabel('Add files from device').setInputFiles(raster('pending.png'))
  await page.getByRole('checkbox', { name: 'Select pending.png' }).check()
  const other = await context.newPage()
  await other.goto('/#/workspace')
  const disable = other.getByRole('button', { name: 'Disable saving and delete stored copies' })
  await expect(disable).toBeVisible()
  // Delay only the writer's open notification. The database, consent
  // change, File bytes, transaction and reload remain native.
  // Keep the patched IDBFactory reachable across the tab switch. WebKit
  // can otherwise expose the native open method again before the click.
  const writer = await page.evaluateHandle(() => {
    const open = indexedDB.open.bind(indexedDB)
    indexedDB.open = (name, version) => {
      const request = open(name, version)
      if (name === 'utility404-workspace') {
        indexedDB.open = open
        request.addEventListener('success', (event) => {
          event.stopImmediatePropagation()
          document.body.dataset.waiting = 'yes'
          window.addEventListener('resume-open', () => request.onsuccess?.call(request, event), {
            once: true,
          })
        })
      }
      return request
    }
    return indexedDB
  })
  await page.bringToFront()
  await page.getByRole('button', { name: 'Save selected locally' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-waiting', 'yes')
  await writer.dispose()
  await other.bringToFront()
  await disable.click()
  await other.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
  const enable = { name: 'Enable file saving' }
  await expect(other.getByRole('button', enable)).toBeEnabled()
  await page.bringToFront()
  await expect(page.getByRole('button', enable)).toBeVisible()
  await page.evaluate(() => {
    window.dispatchEvent(new Event('resume-open'))
  })
  await expect(page.getByRole('button', enable)).toBeEnabled()
  await expect(page.getByText('pending.png', { exact: true })).toBeVisible()
  await other.bringToFront()
  await other.reload()
  await other.getByRole('button', enable).click()
  await expect(disable).toBeEnabled()
  await expect(other.getByText('pending.png', { exact: true })).toHaveCount(0)
})
