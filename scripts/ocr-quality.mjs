import { chromium, firefox, webkit } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { startStatic } from './serve-static.mjs'
import assert from 'node:assert/strict'
const server = await startStatic({ root: process.argv[2] ?? 'dist', prefix: 'Utility404' })
const cases = {
  eng: 'The quick brown fox jumps over the lazy dog',
  vie: 'Nguyễn Đức học tiếng Việt ở Hà Nội',
}
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (const x of a) {
    const next = [row[0] + 1]
    for (let i = 1; i <= b.length; i++)
      next.push(Math.min(row[i] + 1, next[i - 1] + 1, row[i - 1] + Number(x !== b[i - 1])))
    row = next
  }
  return row.at(-1) / a.length
}
const results = []
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage()
      const unexpected = []
      page.on('request', (r) => {
        if (r.url().startsWith('http') && (!r.url().startsWith(server.url) || r.method() !== 'GET'))
          unexpected.push(r.method())
      })
      for (const [language, expected] of Object.entries(cases)) {
        for (const variant of ['clean', 'small', 'sideways', 'bilingual']) {
          const bytes = await readFile('tests/fixtures/ocr-' + language + '.png')
          await page.goto(server.url + '#/tool/image-ocr')
          await page.reload()
          const image = await page.evaluate(
            async ({ raw, variant }) => {
              const img = new Image()
              img.src = 'data:image/png;base64,' + raw
              await img.decode()
              if (variant === 'clean' || variant === 'bilingual') return raw
              const sideways = variant === 'sideways'
              const canvas = document.createElement('canvas')
              canvas.width = sideways ? img.height : Math.round(img.width / 6)
              canvas.height = sideways ? img.width : Math.round(img.height / 6)
              const ctx = canvas.getContext('2d')
              if (sideways) {
                ctx.translate(canvas.width, 0)
                ctx.rotate(Math.PI / 2)
                ctx.drawImage(img, 0, 0)
              } else ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
              return canvas.toDataURL().split(',')[1]
            },
            { raw: bytes.toString('base64'), variant },
          )
          await page
            .getByLabel('Choose files', { exact: true })
            .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
          await page
            .getByLabel('Recognition language')
            .selectOption(variant === 'bilingual' ? 'vie+eng' : language)
          const start = performance.now()
          await page.getByRole('button', { name: 'Run tool', exact: true }).click()
          const element = page.locator('.result-text,[role=alert]').first()
          await element.waitFor()
          const actual = await element.evaluate((e) => e.value ?? '')
          const failure = actual ? '' : await element.innerText()
          const text = actual.normalize('NFC')
          results.push({
            engine: engine.name(),
            language,
            variant,
            text,
            failure,
            ms: Math.round(performance.now() - start),
            cer: distance([...expected], [...text]),
            wer: distance(expected.split(' '), text ? text.split(/\s+/) : []),
          })
        }
      }
      assert.deepEqual(unexpected, [])
    } finally {
      await browser.close()
    }
  }
  await mkdir('release', { recursive: true })
  await writeFile('release/ocr-quality.json', JSON.stringify(results, null, 2) + '\n')
  for (const item of results.filter((r) => r.variant === 'clean')) assert.equal(item.cer, 0)
  console.log('Checked', results.length, 'OCR cases. See release/ocr-quality.json for scores.')
} finally {
  await server.close()
}
