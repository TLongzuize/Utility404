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
