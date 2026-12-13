import { chromium, firefox, webkit } from 'playwright'
import { PDFDocument, PDFName } from 'pdf-lib'
import { readFile } from 'node:fs/promises'
import { startStatic } from './serve-static.mjs'
const server = await startStatic({ root: process.argv[2] || 'dist', prefix: 'Utility404' })
const form = await PDFDocument.create()
form
  .getForm()
  .createTextField('name')
  .addToPage(form.addPage([300, 200]), { x: 10, y: 20, width: 240, height: 40 })
const doc = await PDFDocument.create()
doc.addPage([300, 200])
doc.catalog.set(
  PDFName.of('Sample'),
  doc.context.register(doc.context.stream(new Uint8Array(30 * 1024 ** 2))),
)
const big = Buffer.from(await doc.save())
for (const engine of [chromium, firefox, webkit]) {
  const b = await engine.launch()
  try {
    const page = await b.newPage()
    await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => undefined }))
    page.setDefaultTimeout(30000)
    const run = async (id, files, setup = async () => {}) => {
      await page.goto(server.url + '#/tool/' + id)
      const start = performance.now()
      await page.getByLabel('Choose files', { exact: true }).setInputFiles(files)
      await setup()
      const button = page.getByRole('button', { name: 'Run tool', exact: true })
      if (await button.isEnabled()) await button.click()
      const dl = page.locator('button[aria-label^="Download "], .text-download button').first()
      await dl.or(page.getByRole('alert')).first().waitFor()
      if (!(await dl.isVisible())) {
        console.log(engine.name(), id, await page.getByRole('alert').first().innerText())
        return
      }
      const [download] = await Promise.all([page.waitForEvent('download'), dl.click()])
      const bytes = await readFile(await download.path())
      console.log(engine.name(), id, bytes.length, 'bytes', Math.round(performance.now() - start), 'ms')
      if (id === 'pdf-fill-form')
        console.log((await PDFDocument.load(bytes)).getForm().getTextField('name').getText())
    }
    await run(
      'pdf-fill-form',
      { name: 'name.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await form.save()) },
      () => page.locator('textarea').first().fill('{"name":"Nguyễn Đức"}'),
    )
    const data = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = 1200
      const ctx = canvas.getContext('2d'),
        image = ctx.createImageData(1600, 1200)
      let s = 22
      for (let i = 0; i < image.data.length; i++)
        image.data[i] = i % 4 === 3 ? 255 : (s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 24
      ctx.putImageData(image, 0, 0)
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
    })
    console.log(engine.name(), 'jpeg', Buffer.from(data, 'base64').length)
    await run('image-to-pdf', {
      name: 'noise.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from(data, 'base64'),
    })
    await run('pdf-metadata', { name: 'big.pdf', mimeType: 'application/pdf', buffer: big })
  } catch (e) {
    process.exitCode = 1
    console.log(engine.name(), e.message.slice(0, 300))
  } finally {
    await b.close()
  }
}
await server.close()
