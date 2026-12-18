import { fillField } from './input'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('overview, dark tool screen and Privacy Center pass the selected axe checks', async ({ page }) => {
  await page.goto('/')
  const audit = () =>
    new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect((await audit()).violations).toEqual([])
  await page.getByRole('button', { name: 'Toggle color theme' }).click()
  await page.goto('/#/tool/json-formatter')
  await expect(page.getByRole('heading', { name: 'JSON Formatter', exact: true })).toBeVisible()
  expect((await audit()).violations).toEqual([])
  await page.goto('/#/privacy')
  await expect(page.getByRole('heading', { name: 'Privacy Center', exact: true })).toBeVisible()
  expect((await audit()).violations).toEqual([])
})

test('Vietnamese selection persists and tool search accepts unaccented Vietnamese', async ({ page }) => {
  await page.goto('/#/settings')
  await page.getByLabel('Language', { exact: true }).selectOption('vi')
  await expect(page.getByRole('heading', { name: 'Cài đặt', exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi')
  await page.getByRole('button', { name: 'Tìm trong tất cả công cụ' }).click()
  const search = page.getByRole('dialog').getByRole('combobox')
  await fillField(search, 'tieng viet')
  const options = page.getByRole('dialog').getByRole('option')
  await expect(options.filter({ hasText: 'Nhận dạng chữ trong ảnh' })).toHaveCount(1)
  await expect(options.filter({ hasText: 'Nhận dạng chữ PDF quét' })).toHaveCount(1)
  await search.press('Escape')
  await expect(page.getByRole('button', { name: 'Tìm trong tất cả công cụ' })).toBeFocused()
  await page.getByRole('button', { name: 'Tìm trong tất cả công cụ' }).press('Enter')
  await fillField(search, 'gop pdf')
  await search.press('Enter')
  await expect(page.getByRole('heading', { name: 'Gộp PDF', exact: true })).toBeVisible()
})
