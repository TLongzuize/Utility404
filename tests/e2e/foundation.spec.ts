import { fillField } from './input'
import { origin as e2eOrigin } from './origin'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('responsive overview, keyboard search, worker output and downloads stay local', async ({ page }) => {
  const attemptedExternal: string[] = []
  await page.context().route('**/*', (route) => {
    const request = route.request()
    if (!request.url().startsWith(e2eOrigin + '/') || request.method() !== 'GET') {
      attemptedExternal.push(request.url())
      return route.abort()
    }
    return route.continue()
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Everything you need. Nothing to pay.' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  )
  await page.keyboard.press('Control+k')
  const search = page.getByRole('combobox', { name: 'Search by tool name or keyword' })
  await fillField(search, 'json formatter')
  await search.press('Enter')
  await expect(page.getByRole('heading', { name: 'JSON Formatter', exact: true })).toBeVisible()
  await fillField(page.getByLabel('JSON input'), '{"local":true}')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('{\n  "local": true\n}')
  await fillField(page.getByLabel('Output filename'), 'local-check')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('local-check.json')
  expect(await readFile((await download.path())!, 'utf8')).toBe('{\n  "local": true\n}')
  // Playwright BiDi sets cache bypass for the entire browser when routing
  // requests. Remove interception while this context is still alive so the
  // next offline test can read its own worker cache in the same process.
  await page.context().unrouteAll({ behavior: 'wait' })
  expect(attemptedExternal).toEqual([])
})

test('invalid data can be corrected and preferences survive a reload', async ({ page }) => {
  await page.goto('/#/tool/json-validator')
  await fillField(page.getByLabel('JSON input'), '[')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await fillField(page.getByLabel('JSON input'), 'null')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByLabel('Result text')).toHaveValue('Valid JSON.')
  await page.getByRole('button', { name: 'Favorite JSON Validator' }).click()
  await page.getByRole('button', { name: 'Toggle color theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Favorite JSON Validator' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  if (page.viewportSize()!.width <= 920) await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Privacy Center' }).first().click()
  await page.getByRole('button', { name: 'Clear history' }).click()
  await expect(page.getByRole('button', { name: 'Clear history' })).toBeDisabled()
})
