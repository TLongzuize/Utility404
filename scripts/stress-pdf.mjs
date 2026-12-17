// Two real, uncompressed grayscale image XObjects, no large fixtures in Git.
import { PDFDocument, PDFName } from 'pdf-lib'
import { launchBrowser, selectEngines } from './browser-engines.mjs'
import { startStatic } from './serve-static.mjs'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const engines = selectEngines(process.argv.slice(3).filter((name) => name !== '--baseline'))
const temp = await mkdtemp(join(tmpdir(), 'u404-pdf-'))
const hash = (x) => createHash('sha256').update(x).digest('hex')
const key = PDFName.of
const server = await startStatic({ root: process.argv[2] ?? 'dist', prefix: 'Utility404' })
try {
  const files = [],
    expected = []
  for (let index = 0; index < 2; index++) {
    const doc = await PDFDocument.create()
    const page = doc.addPage([512 + index, 480])
    const pixels = Buffer.alloc(4096 * 3840)
    for (let n = 0; n < pixels.length; n++) pixels[n] = (n + index) % 251
    const image = doc.context.stream(pixels, {
      Type: 'XObject',
      Subtype: 'Image',
      Width: 4096,
      Height: 3840,
      BitsPerComponent: 8,
      ColorSpace: 'DeviceGray',
    })
    page.node.set(key('Resources'), doc.context.obj({ XObject: { Sample: doc.context.register(image) } }))
    page.node.set(
      key('Contents'),
      doc.context.register(doc.context.stream(Buffer.from('q 512 0 0 480 0 0 cm /Sample Do Q'))),
    )
    const path = join(temp, 'sheet' + index + '.pdf')
    await writeFile(path, await doc.save())
    files.push(path)
    expected.push(hash(pixels))
  }
  for (const engine of engines) {
    const b = await launchBrowser(engine)
    try {
      const page = await b.newPage()
      await page.addInitScript(() =>
        Object.defineProperty(navigator, 'deviceMemory', { get: () => undefined }),
      )
      await page.goto(server.url + '#/tool/merge-pdf')
      assert.equal(await page.evaluate(() => navigator.deviceMemory), undefined)
      await page.getByLabel('Choose files', { exact: true }).setInputFiles(files)
      const run = page.getByRole('button', { name: 'Run tool', exact: true })
      await page.getByText('sheet1.pdf', { exact: true }).first().waitFor()
      if (process.argv.includes('--baseline')) {
        await page
          .getByText(/256 MiB working budget/)
          .first()
          .waitFor()
        assert(await run.isDisabled())
        console.log(engine.name(), 'rejected 30 MiB as expected')
        continue
      }
      const start = performance.now()
      await run.click()
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Download merged.pdf', exact: true }).click(),
      ])
      const data = await readFile(await download.path())
      const ms = Math.round(performance.now() - start)
      const doc = await PDFDocument.load(data)
      assert.equal(doc.getPageCount(), 2)
      for (const [i, p] of doc.getPages().entries()) {
        assert.equal(p.getWidth(), 512 + i)
        const image = p.node.Resources().lookup(key('XObject')).lookup(key('Sample'))
        assert.equal(hash(image.getContents()), expected[i])
      }
      console.log(
        engine.name(),
        b.version(),
        data.length,
        'bytes',
        ms,
        'ms',
        'two page sizes, order and two pixel stream digests match',
      )
    } finally {
      await b.close()
    }
  }
} finally {
  await server.close()
  await rm(temp, { recursive: true, force: true })
}
