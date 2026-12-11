import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { writeWave } from '../../src/engine/wave'
import { png } from './fixtures'

const syntheticWave = async () => ({
  name: 'tone.wav', mimeType: 'audio/wav',
  buffer: Buffer.from(await writeWave({ sampleRate: 8000, tracks: [Float32Array.from({ length: 8000 }, (_, frame) => .4 * Math.sin(frame / 20))] }, 'tone.wav').arrayBuffer()),
})

test('audio clipping and waveform output have real data', async ({ page }) => {
  const wav = await syntheticWave()
  await page.goto('/#/tool/audio-cut')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(wav)
  await page.getByLabel('Start (seconds)').fill('0.25')
  await page.getByLabel('End (seconds)').fill('0.75')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download tone-cut.wav' }).click()
  const output = await readFile((await (await pending).path())!)
  expect(output.toString('ascii', 0, 4)).toBe('RIFF')
  expect(output.readUInt32LE(40)).toBe(8000)
  await page.goto('/#/tool/audio-waveform')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(wav)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByAltText('Preview of tone-waveform.png')).toBeVisible()
})

test('native audio decode exports playable WAV or explains a missing MP3 codec', async ({ page }) => {
  await page.goto('/#/tool/audio-convert')
  const mp3 = await readFile(new URL('../fixtures/tone.mp3', import.meta.url))
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name: 'tone.mp3', mimeType: 'audio/mpeg', buffer: mp3 })
  await page.getByRole('button', { name: 'Run tool' }).click()
  const output = page.getByRole('button', { name: 'Download tone-convert.wav' })
  const error = page.getByRole('alert')
  await expect(output.or(error)).toBeVisible()
  if (await output.isVisible()) {
    const pending = page.waitForEvent('download')
    await output.click()
    const data = await readFile((await (await pending).path())!)
    expect(data.toString('ascii', 8, 12)).toBe('WAVE')
    expect(data.readUInt32LE(40)).toBeGreaterThan(1000)
  } else {
    expect(await page.evaluate(() => document.createElement('audio').canPlayType('audio/mpeg'))).toBe('')
    await expect(error).toContainText('does not recognize the recording codec')
  }
})

test('browser video decoder generates frame and contact sheet PNGs', async ({ page }) => {
  await page.goto('/#/tool/video-metadata')
  const supportedMp4 = await page.evaluate(() => !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.42C00A"'))
  const extension = supportedMp4 ? 'mp4' : 'webm'
  const video = { name: `clip.${extension}`, mimeType: `video/${extension}`, buffer: await readFile(new URL(`../fixtures/color-bars.${extension}`, import.meta.url)) }
  const choose = () => page.getByLabel('Choose files', { exact: true }).setInputFiles(video)
  const run = () => page.getByRole('button', { name: 'Run tool' }).click()
  await choose()
  await run()
  await expect(page.getByLabel('Result text')).toHaveValue(/Dimensions: 64 × 48/)
  for (const [id, name, width, height] of [['video-frame', 'frame', 64, 48], ['video-thumbnails', 'thumbnails', 960, 360]] as const) {
    await page.goto(`/#/tool/${id}`)
    await choose()
    await run()
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: `Download clip-${name}.png` }).click()
    const output = await readFile((await (await pending).path())!)
    expect(output.subarray(0, 8)).toEqual(png.subarray(0, 8))
    expect(output.readUInt32BE(16)).toBe(width)
    expect(output.readUInt32BE(20)).toBe(height)
  }
})

test('cancel releases an active worker and allows the same job to retry', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Worker.prototype.postMessage
    const terminate = Worker.prototype.terminate
    const paused = new WeakSet<Worker>()
    let first = true
    Worker.prototype.postMessage = function (message: unknown, options?: StructuredSerializeOptions | Transferable[]) {
      if (first) {
        first = false
        paused.add(this)
        document.documentElement.dataset.testWorker = 'paused'
        return
      }
      original.call(this, message, Array.isArray(options) ? { transfer: options } : options)
    }
    Worker.prototype.terminate = function () {
      if (paused.has(this)) document.documentElement.dataset.testWorker = 'terminated'
      terminate.call(this)
    }
  })
  await page.goto('/#/tool/audio-convert')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(await syntheticWave())
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-test-worker', 'paused')
  await page.getByRole('button', { name: 'Cancel processing' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-test-worker', 'terminated')
  await expect(page.getByText('Processing canceled.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download tone-convert.wav' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('button', { name: 'Download tone-convert.wav' })).toBeVisible()
})

async function readVideoPng(page: import('@playwright/test').Page, name: string, points: number[][]) {
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: `Download ${name}`, exact: true }).click()
  const bytes = await readFile((await (await pending).path())!)
  expect(bytes.subarray(0, 8)).toEqual(png.subarray(0, 8))
  return page.evaluate(async ({ bytes, points }) => {
    const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
    const canvas = new OffscreenCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    image.close()
    return { width: canvas.width, height: canvas.height, pixels: points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data)) }
  }, { bytes: Array.from(bytes), points })
}

function expectVideoColor(pixel: number[], color: 'red' | 'blue') {
  const [r, g, b, a] = pixel
  expect(a).toBe(255)
  expect(g).toBeLessThan(55)
  expect(color === 'red' ? r : b).toBeGreaterThan(210)
  expect(color === 'red' ? b : r).toBeLessThan(45)
}

test('U404-001 U404-023 WebM: exact PNG pixels across repeated seeks, boundaries and sheet tiles', async ({ page }) => {
  test.setTimeout(55_000)
  const file = { name: 'audit-red-blue.webm', mimeType: 'video/webm', buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)) }
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  for (const [time, color] of [['0', 'red'], ['0.5', 'red'], ['1.4', 'blue'], ['1.8', 'blue'], ['1.4', 'blue'], ['0.5', 'red'], ['2', 'blue']] as const) {
    await page.getByLabel('Frame time (seconds)').fill(time)
    await page.getByRole('button', { name: 'Run tool' }).click()
    const output = await readVideoPng(page, 'audit-red-blue-frame.png', [[32, 24], [12, 12]])
    expect([output.width, output.height]).toEqual([64, 48])
    output.pixels.forEach(pixel => expectVideoColor(pixel, color))
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  }
  await page.goto('/#/tool/video-thumbnails')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  for (const [label, value] of [['Thumbnail count', '2'], ['Columns', '2'], ['Thumbnail width (pixels)', '64']]) await page.getByLabel(label, { exact: true }).fill(value)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const sheet = await readVideoPng(page, 'audit-red-blue-thumbnails.png', [[32, 24], [96, 24]])
  expect([sheet.width, sheet.height]).toEqual([128, 48])
  expectVideoColor(sheet.pixels[0], 'red')
  expectVideoColor(sheet.pixels[1], 'blue')
})

for (const [stem, extension] of [['red-blue-1fps', 'webm'], ['red-blue-vfr', 'mp4']]) test(`R2-01 ${stem} downloads respect long frames, the boundary and repeated sheet seeks`, async ({ page }) => {
  const name = `${stem}.${extension}`
  const file = { name, mimeType: `video/${extension}`, buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)) }
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  for (const [time, color] of [['0.10', 'red'], ['0.75', 'red'], ['1.10', 'blue'], ['1.75', 'blue'], ['0.999', 'red'], ['1', 'blue']] as const) {
    await page.getByLabel('Frame time (seconds)').fill(time)
    await page.getByRole('button', { name: 'Run tool' }).click()
    const output = await readVideoPng(page, `${stem}-frame.png`, [[32, 24]])
    expect([output.width, output.height]).toEqual([64, 48])
    expectVideoColor(output.pixels[0], color)
  }

  await page.goto('/#/tool/video-thumbnails')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  await page.getByLabel('Thumbnail width (pixels)', { exact: true }).fill('64')
  for (const count of [2, 6]) {
    await page.getByLabel('Thumbnail count', { exact: true }).fill(String(count))
    await page.getByLabel('Columns', { exact: true }).fill(String(count))
    await page.getByRole('button', { name: 'Run tool' }).click()
    const sheet = await readVideoPng(page, `${stem}-thumbnails.png`, Array.from({ length: count }, (_, index) => [index * 64 + 32, 24]))
    expect([sheet.width, sheet.height]).toEqual([64 * count, 48])
    sheet.pixels.forEach((pixel, index) => expectVideoColor(pixel, index < count / 2 ? 'red' : 'blue'))
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  }
})

test('U404-001 H.264 pixels when available and bounded fallback without frame callbacks', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLVideoElement.prototype, 'requestVideoFrameCallback', { configurable: true, value: undefined })
  })
  await page.goto('/#/tool/video-frame')
  const mp4 = await page.evaluate(() => !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.42C01E"'))
  const extension = mp4 ? 'mp4' : 'webm'
  test.info().annotations.push({ type: 'codec', description: mp4 ? 'H.264 Baseline via seek/paint fallback' : 'VP9 fallback because H.264 is unavailable' })
  const name = `audit-red-blue.${extension}`
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name, mimeType: `video/${extension}`, buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)) })
  await page.getByLabel('Frame time (seconds)').fill('1.4')
  await page.getByRole('button', { name: 'Run tool' }).click()
  expectVideoColor((await readVideoPng(page, 'audit-red-blue-frame.png', [[32, 24]])).pixels[0], 'blue')
})

test('U404-001 stale presentation cannot confirm a seek and cancel removes decoder and object URL', async ({ page }) => {
  await page.addInitScript(() => {
    const revoke = URL.revokeObjectURL
    URL.revokeObjectURL = url => {
      if (url === document.documentElement.dataset.auditDecoder) document.documentElement.dataset.auditRevoked = 'yes'
      revoke(url)
    }
    const sent = new WeakSet<HTMLVideoElement>()
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (callback) {
      document.documentElement.dataset.auditDecoder = this.src
      if (sent.has(this)) return 0
      sent.add(this)
      return window.setTimeout(() => callback(performance.now(), {
        mediaTime: 1.4, presentationTime: -1, expectedDisplayTime: 0,
        width: 64, height: 48, presentedFrames: 1,
      }), 0)
    }
    HTMLVideoElement.prototype.cancelVideoFrameCallback = id => window.clearTimeout(id)
  })
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({ name: 'audit-red-blue.webm', mimeType: 'video/webm', buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)) })
  await page.getByLabel('Frame time (seconds)').fill('1.4')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-audit-decoder', /blob:/)
  await page.getByRole('button', { name: 'Cancel processing', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-audit-revoked', 'yes')
  await expect(page.locator('.frame-decoder')).toHaveCount(0)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByRole('alert')).toContainText('could not confirm a frame')
  await expect(page.getByRole('button', { name: 'Download audit-red-blue-frame.png' })).toHaveCount(0)
})
