import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { readFileSync } from 'node:fs'
const catalog = JSON.parse(readFileSync('catalog/stable.json', 'utf8'))
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { raster } from './fixtures'

test('Studio search is bilingual and moves actual resized bytes into Workspace', async ({ page }) => {
  const external: string[] = []
  page.on('request', (request) => {
    if (
      /^https?:/.test(request.url()) &&
      (!request.url().startsWith(e2eOrigin + '/') || request.method() !== 'GET')
    )
      external.push(request.url())
  })
  await page.goto('/')
  const find = page.getByRole('searchbox', { name: 'Find a tool' })
  for (const query of ['gộp pdf', 'gop pdf', 'merge pdf']) {
    await fillField(find, query)
    await expect(page.locator('.tool-card-link').first()).toHaveAttribute('href', '#/tool/merge-pdf')
  }
  await fillField(find, 'đổi kích thước ảnh')
  await page.locator('.tool-card-link').first().click()
  await expect(page).toHaveURL(/#\/tool\/image-resize$/)
  const long = 'ảnh-' + 'dài'.repeat(22) + '.png'
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(raster(long))
  await expect(page.locator('.file-description strong')).toHaveText(long)
  await fillField(page.getByLabel('Width (pixels)'), '8')
  await fillField(page.getByLabel('Height (pixels)'), '8')
  await page.getByRole('button', { name: 'Run tool', exact: true }).click()
  const output = page.getByRole('region', { name: 'Tool output' })
  await fillField(output.getByLabel('Output filename'), 'sample')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    output.getByRole('button', { name: 'Download sample.png' }).click(),
  ])
  const png = await readFile((await file.path())!)
  expect(png.toString('hex', 0, 8)).toBe('89504e470d0a1a0a')
  expect(png.readUInt32BE(16)).toBe(8)
  await output.getByRole('button', { name: 'Save to workspace' }).click()
  await page.goto('/#/workspace')
  await page.getByRole('button', { name: 'Select all files' }).click()
  await expect(page.getByRole('checkbox', { name: 'Select sample.png' })).toBeChecked()
  await expect(page.getByText('1 selected', { exact: true })).toBeVisible()
  const [copy] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download sample.png' }).click(),
  ])
  expect((await readFile((await copy.path())!)).equals(png)).toBe(true)
  await page.getByRole('button', { name: 'Deselect all files' }).click()
  await expect(page.getByRole('button', { name: 'Send to tool' })).toBeDisabled()
  expect(external).toEqual([])
})

test('Studio short viewport, keyboard navigation, filtered deep links and language switch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 310 })
  await page.goto('/')
  await expect(page.locator('main h1')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip-link')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press('Control+k')
  const field = page.getByRole('combobox')
  await expect(field).toBeFocused()
  await fillField(field, 'image')
  await field.press('ArrowDown')
  await expect(page.getByRole('option', { selected: true })).toBeInViewport()
  await field.press('Escape')
  await expect(page.getByRole('main')).toBeFocused()
  await page.getByRole('button', { name: 'Switch to Vietnamese' }).click()
  await fillField(page.getByRole('searchbox', { name: 'Tìm công cụ' }), 'json formatter')
  await page.getByRole('searchbox', { name: 'Tìm công cụ' }).press('Enter')
  await expect(page.locator('.tool-card h2').first()).toHaveText('Định dạng JSON')
  await page.locator('.catalog-filters a[href*="category/developer"]').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await expect(page.locator('.catalog-search input')).toHaveValue('json formatter')
  await expect(page.locator('.tool-card').first()).toContainText('Thụt lề JSON')
})

test('Studio workflow replaces one step, saves v1 and deletes the definition without clearing the draft', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#/workflows')
  await page.getByRole('button', { name: 'Jump to presets' }).click()
  await expect(page.locator('.workflow-presets')).toBeFocused()
  await page.getByRole('button', { name: 'Format JSON and export CSV', exact: true }).click()
  await page.locator('.step-map button').first().click()
  await expect(page.locator('.workflow-step').first()).toBeFocused()
  await page.locator('.replace-step summary').first().click()
  await page.getByLabel('Replace step 1').selectOption('json-minifier')
  await expect(page.locator('.workflow-step h3').first()).toHaveText('JSON Minifier')
  await fillField(page.getByLabel('Workflow name'), 'Studio sample')
  await page.getByRole('button', { name: 'Save workflow locally' }).click()
  await expect(page.getByRole('button', { name: 'Studio sample', exact: true })).toBeVisible()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('utility404.workflows')!))
  expect((await saved())[0]).toMatchObject({
    version: 1,
    steps: [{ tool: 'json-minifier' }, { tool: 'json-to-csv' }],
  })
  const remove = page.getByRole('button', { name: 'Delete workflow Studio sample' })
  await remove.click()
  await page.keyboard.press('Escape')
  expect(await saved()).toHaveLength(1)
  await remove.click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('.workflow-presets')).toBeFocused()
  expect(await saved()).toHaveLength(0)
  await expect(page.getByLabel('Workflow name')).toHaveValue('Studio sample')
  await page.getByRole('button', { name: 'Review and run' }).click()
  await fillField(page.getByLabel('Workflow input text'), '[{"count":9007199254740993}]')
  await page.getByRole('button', { name: 'Run workflow', exact: true }).click()
  await expect(page.getByLabel('Workflow result text')).toHaveValue('count\n9007199254740993')
})

test('Storage denial leaves temporary input downloadable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Storage unavailable', 'SecurityError')
      },
    }),
  )
  await page.goto('/#/workspace')
  await page.getByLabel('Add files from device').setInputFiles(raster())
  await page.getByRole('button', { name: 'Enable file saving' }).click()
  await expect(page.getByRole('alert')).toContainText('keep working with temporary files')
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download gradient.png' }).click(),
  ])
  expect((await readFile((await file.path())!)).equals(raster().buffer)).toBe(true)
})

test.describe('Studio offline resources', () => {
  test.use({ serviceWorkers: 'allow' })
  test('Both themes, sprites and Vietnamese are in the shell cache', async ({ page, context }) => {
    await page.goto('/#/privacy')
    await expect(page.getByRole('button', { name: 'Offline packs' })).toHaveCount(0)
    await page.getByRole('link', { name: 'Manage in Settings' }).click()
    await expect(page).toHaveURL(/#\/settings\?section=offline$/)
    await expect(page.locator('#offline-controls')).toBeFocused()
    await page.goto('/#/privacy?section=offline')
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible()
    await expect(page.locator('#offline-controls')).toBeFocused()
    await expect(page.getByRole('button', { name: 'Install PDF pack' })).toBeVisible({ timeout: 15000 })
    for (const name of ['studio-day.png', 'studio-night.png', 'sprites.svg', 'mark.svg']) {
      expect(await page.evaluate(async (asset) => (await caches.match('./assets/' + asset))?.ok, name)).toBe(
        true,
      )
    }
    await context.setOffline(true)
    await page.goto('/#/home')
    await expect(page.locator('#home-title')).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: 'Switch to Vietnamese' }).click()
    await page.getByRole('button', { name: 'Đổi giao diện màu' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.locator('#home-title')).toContainText('Mọi thứ bạn cần')
    await expect
      .poll(() =>
        page
          .locator('.shortcut .sprite')
          .first()
          .evaluate((e) => (e as SVGSVGElement).getBBox().width),
      )
      .toBeGreaterThan(0)
    await page.evaluate(async () => {
      for (const t of ['day', 'night']) {
        const img = new Image()
        img.src = './assets/studio-' + t + '.png'
        await img.decode()
      }
    })
    await page.goto('/#/tools')
    await page.reload()
    const cards = page.locator('.tool-card-link')
    await expect(cards).toHaveCount(Object.keys(catalog).length)
    await expect
      .poll(() =>
        cards.evaluateAll((links) => {
          const ids = new Set<string>()
          for (const link of links) {
            const id = (link as HTMLAnchorElement).hash.slice('#/tool/'.length)
            const svg = link.querySelector('svg.sprite')
            const href = svg?.querySelector('use')?.getAttribute('href')
            if (href?.endsWith('#tool-' + id) && (svg as SVGSVGElement).getBBox().width > 0) ids.add(id)
          }
          return ids.size
        }),
      )
      .toBe(Object.keys(catalog).length)
  })
})

test('the same pixel artwork follows a tool through discovery, favorites, search and mobile detail', async ({
  page,
}) => {
  await page.goto('/')
  const shortcut = page.locator('.shortcut a[href="#/tool/merge-pdf"]')
  await expect(shortcut.locator('use')).toHaveAttribute('href', /#tool-merge-pdf$/)
  const icon = await shortcut.locator('use').getAttribute('href')
  await expect(page.locator('.category-card .sprite')).toHaveCount(10)
  await expect(page.locator('.sidebar .nav-link .sprite')).toHaveCount(19)
  await expect(page.locator('.sidebar a[href="#/extensions"] .sprite use')).toHaveAttribute(
    'href',
    /#nav-extensions$/,
  )
  await page.getByRole('button', { name: 'Favorite Merge PDF', exact: true }).click()
  await page.goto('/#/favorites')
  await expect(page.locator('main .tool-card use')).toHaveAttribute('href', icon!)
  await page.keyboard.press('Control+k')
  const field = page.getByRole('combobox')
  await fillField(field, 'gop pdf')
  await expect(page.locator('.search-result use').first()).toHaveAttribute('href', icon!)
  await field.press('Enter')
  await page.setViewportSize({ width: 320, height: 568 })
  const detail = page.locator('.tool-heading .sprite')
  await expect(detail).toBeInViewport()
  await expect(detail.locator('use')).toHaveAttribute('href', icon!)
  for (const id of ['audio-cut', 'temperature']) {
    await page.goto('/#/tool/' + id)
    await expect(detail.locator('use')).toHaveAttribute('href', new RegExp('#tool-' + id + '$'))
    await expect.poll(() => detail.evaluate((e) => (e as SVGSVGElement).getBBox().width)).toBeGreaterThan(0)
  }
})
