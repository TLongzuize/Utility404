import { test, expect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { startStatic } from '../../scripts/serve-static.mjs'

test.use({ serviceWorkers: 'allow' })

// A fresh worker scope per variant keeps the response fixtures independent.
for (const changed of [false, true]) {
  const scenario = changed ? 'modified application HTML' : 'a toolbar insertion'
  test(`Preview verifies both HTML paths with ${scenario}`, async ({ page }) => {
    const server = await startStatic({ root: 'dist' })
    try {
      const index = await readFile('dist/index.html', 'utf8')
      const sw = await readFile('dist/sw.js', 'utf8')
      const { identifier } = JSON.parse(sw.slice(sw.indexOf('{'), sw.indexOf(';\n')))
      const files = await Promise.all(
        ['index.html', 'sw.js', 'app.webmanifest'].map(async (path) => {
          const body = await readFile('dist/' + path)
          return { path, bytes: body.length, sha256: createHash('sha256').update(body).digest('hex') }
        }),
      )
      const toolbar = '<script defer src="https://vercel.live/_next-live/feedback/feedback.js"></script>'
      const skipped: string[] = []
      await page.route(server.url + '**', async (route) => {
        const request = route.request()
        const path = new URL(request.url()).pathname.slice(1)
        const skip = request.headers()['x-vercel-skip-toolbar'] === '1'
        if (skip) skipped.push(path)
        if (['check.html', 'check.css', 'check.js', 'host-policy.mjs'].includes(path))
          return route.fulfill({ path: 'scripts/' + path })
        if (path === 'check.json') return route.fulfill({ json: { identifier, files } })
        if (path === '' || path === 'index.html') {
          const response = await route.fetch()
          const markup = changed ? index.replace('Utility404', 'Changed404') : index
          return route.fulfill({
            response,
            body: skip ? markup : markup.replace('</body>', toolbar + '</body>'),
          })
        }
        return route.continue()
      })
      await page.goto(server.url + 'check.html')
      const check = page.getByRole('button', { name: 'Kiểm tra', exact: true })
      await check.click()
      await expect(check).toBeEnabled({ timeout: 20000 })
      const details = page.locator('pre')
      await expect(details).toContainText('Preview thông thường · 2/4')
      await expect(details).toContainText('SHA-256')
      await expect(details).not.toContainText('Changed404')
      expect(skipped.sort()).toEqual(['', 'index.html'])
      if (changed) {
        await expect(details).toContainText('Kiểm tự động · 2/4')
        await expect(page.locator('output')).toHaveText('Cần kiểm tra lại')
        await expect(details).not.toContainText('thanh Vercel')
      } else {
        await expect(details).toContainText('Kiểm tự động · 4/4')
        await expect(details).toContainText('thanh Vercel')
        await expect(page.locator('output')).toHaveText('Bản dựng khớp, Preview khác')
      }
    } finally {
      await server.close()
    }
  })
}
