import { PDFDocument } from 'pdf-lib'
import { launchBrowser, selectEngines } from './browser-engines.mjs'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { startStatic } from './serve-static.mjs'
import assert from 'node:assert/strict'
const requested = [...new Set(process.argv.slice(3))]
const engines = selectEngines(requested)
const output = requested.length
  ? 'release/ocr-quality-' + requested.join('-') + '.json'
  : 'release/ocr-quality.json'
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
  for (const engine of engines) {
    const browser = await launchBrowser(engine)
    try {
      const page = await browser.newPage()
      const unexpected = []
      page.on('request', (r) => {
        if (r.url().startsWith('http') && (!r.url().startsWith(server.url) || r.method() !== 'GET'))
          unexpected.push(r.method())
      })
      const screenshot = await browser.newPage({ viewport: { width: 740, height: 85 } })
      await screenshot.setContent(
        '<body style="font:24px sans-serif;margin:24px;color:#223528">' + cases.vie + '</body>',
      )
      const capture = await screenshot.screenshot()
      await screenshot.close()
      const scan = await PDFDocument.create()
      for (const lang of ['eng', 'vie']) {
        const image = await scan.embedPng(await readFile('tests/fixtures/ocr-' + lang + '.png'))
        scan.addPage([740, 82.5]).drawImage(image, { x: 0, y: 0, width: 740, height: 82.5 })
      }
      const pdf = { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await scan.save()) }
      for (const [language, reference] of Object.entries(cases)) {
        for (const variant of [
          'clean',
          'small',
          'upside-down',
          'sideways',
          'bilingual',
          'corrected',
          'blur',
          'uneven',
          'small-rescaled',
          ...(language === 'vie' ? ['screenshot', 'mixed', 'scanned-pdf'] : []),
        ]) {
          const scanned = variant === 'scanned-pdf'
          const expected = scanned
            ? cases.eng + '\n\n\f\n\n' + cases.vie
            : variant === 'mixed'
              ? cases.eng + '\n' + cases.vie
              : reference
          const bytes = await readFile('tests/fixtures/ocr-' + language + '.png')
          console.log(engine.name(), language, variant)
          await page.goto(
            server.url +
              (variant === 'corrected' ? '#/workflows' : scanned ? '#/tool/pdf-ocr' : '#/tool/image-ocr'),
          )
          await page.reload()
          const image = await page.evaluate(
            async ({ raw, variant, english }) => {
              const img = new Image()
              img.src = 'data:image/png;base64,' + raw
              await img.decode()
              if (variant === 'clean' || variant === 'bilingual') return raw
              if (['blur', 'uneven', 'small-rescaled', 'mixed', 'upside-down'].includes(variant)) {
                const canvas = document.createElement('canvas')
                canvas.width = img.width
                canvas.height = img.height * (variant === 'mixed' ? 2 : 1)
                const ctx = canvas.getContext('2d')
                if (variant === 'mixed') {
                  const first = new Image()
                  first.src = 'data:image/png;base64,' + english
                  await first.decode()
                  ctx.drawImage(first, 0, 0)
                  ctx.drawImage(img, 0, img.height)
                } else if (variant === 'upside-down') {
                  ctx.translate(img.width, img.height)
                  ctx.rotate(Math.PI)
                  ctx.drawImage(img, 0, 0)
                } else if (variant === 'blur') {
                  // Fixed 5x5 box blur, including browsers without Canvas filter.
                  ctx.fillStyle = 'white'
                  ctx.fillRect(0, 0, canvas.width, canvas.height)
                  for (let i = 0; i < 25; i++) {
                    ctx.globalAlpha = 1 / (i + 1)
                    ctx.drawImage(img, (i % 5) - 2, Math.floor(i / 5) - 2)
                  }
                } else if (variant === 'uneven') {
                  ctx.drawImage(img, 0, 0)
                  const shade = ctx.createLinearGradient(0, 0, img.width, img.height)
                  shade.addColorStop(0, 'rgba(0,0,0,.55)')
                  shade.addColorStop(1, 'rgba(0,0,0,0)')
                  ctx.fillStyle = shade
                  ctx.fillRect(0, 0, img.width, img.height)
                } else {
                  const small = document.createElement('canvas')
                  small.width = Math.round(img.width / 6)
                  small.height = Math.round(img.height / 6)
                  small.getContext('2d').drawImage(img, 0, 0, small.width, small.height)
                  ctx.drawImage(small, 0, 0, img.width, img.height)
                }
                return canvas.toDataURL().split(',')[1]
              }
              const sideways = variant === 'sideways' || variant === 'corrected'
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
            {
              raw: bytes.toString('base64'),
              variant,
              english: (await readFile('tests/fixtures/ocr-eng.png')).toString('base64'),
            },
          )
          const file = scanned
            ? pdf
            : {
                name: 'test.png',
                mimeType: 'image/png',
                buffer: variant === 'screenshot' ? capture : Buffer.from(image, 'base64'),
              }
          const corrected = variant === 'corrected'
          if (corrected) {
            const definition = {
              type: 'utility404-workflow',
              version: 1,
              name: 'Upright',
              steps: [
                { tool: 'image-rotate', options: { rotation: '270', format: 'png' } },
                { tool: 'image-ocr', options: { language } },
              ],
            }
            await page.getByLabel('Import workflow file').setInputFiles({
              name: 'upright.json',
              mimeType: 'application/json',
              buffer: Buffer.from(JSON.stringify(definition)),
            })
            await page.locator('input[value="Upright"]').waitFor()
            await page.getByLabel('Choose workflow files').setInputFiles(file)
          } else {
            await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
            await page
              .getByLabel('Recognition language')
              .selectOption(['bilingual', 'mixed', 'scanned-pdf'].includes(variant) ? 'vie+eng' : language)
          }
          const start = performance.now()
          await page
            .getByRole('button', { name: corrected ? 'Run workflow' : 'Run tool', exact: true })
            .click()
          const element = (
            corrected
              ? page.getByLabel('Workflow result text').or(page.locator('[role=alert]'))
              : page.locator('.result-text,[role=alert]')
          ).first()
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
            scores: await page.locator('.facts dd').allTextContents(),
            warned: await page.getByText(/^Low OCR confidence/).isVisible(),
            cer: distance([...expected], [...text]),
            wer: distance(expected.split(/\s+/), text ? text.split(/\s+/) : []),
            expected,
          })
        }
      }
      assert.deepEqual(unexpected, [])
    } finally {
      await browser.close()
    }
  }
  await mkdir('release', { recursive: true })
  await writeFile(output, JSON.stringify(results, null, 2) + '\n')
  for (const engine of engines) assert.equal(results.filter((r) => r.engine === engine.name()).length, 21)
  for (const item of results.filter(
    (r) =>
      ['clean', 'upside-down', 'corrected', 'bilingual', 'scanned-pdf'].includes(r.variant) ||
      (r.language === 'vie' && r.variant === 'uneven'),
  ))
    assert.equal(item.cer, 0)
  for (const item of results)
    if (['small', 'small-rescaled'].includes(item.variant) && item.cer > 0)
      assert(item.warned, item.engine + ' ' + item.language + ' ' + item.variant)
  console.log('Checked', results.length, 'OCR cases. See', output, 'for scores.')
} finally {
  await server.close()
}
