import { fillField } from './input'
import { readFile } from 'node:fs/promises'
import { expect, test, type Locator } from '@playwright/test'
import { writeWave } from '../../src/engine/wave'
import { png } from './fixtures'

// BiDi fill can append to a numeric default or leave React with the previous
// value. Verify the actual time/dimensions before judging the downloaded pixels.
async function setNumber(input: Locator, value: string) {
  await fillField(input, value)
  await expect(input).toHaveJSProperty('valueAsNumber', Number(value))
}

const syntheticWave = async () => ({
  name: 'tone.wav',
  mimeType: 'audio/wav',
  buffer: Buffer.from(
    await writeWave(
      {
        sampleRate: 8000,
        tracks: [Float32Array.from({ length: 8000 }, (_, frame) => 0.4 * Math.sin(frame / 20))],
      },
      'tone.wav',
    ).arrayBuffer(),
  ),
})

test('audio clipping and waveform output have real data', async ({ page }) => {
  const wav = await syntheticWave()
  await page.goto('/#/tool/audio-cut')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(wav)
  await setNumber(page.getByLabel('Start (seconds)'), '0.25')
  await setNumber(page.getByLabel('End (seconds)'), '0.75')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download tone-cut.wav' }).click()
  const output = await readFile((await (await pending).path())!)
  expect(output.toString('ascii', 0, 4)).toBe('RIFF')
  expect(output.readUInt32LE(40)).toBe(8000)
  await page.goto('/#/tool/audio-waveform')
  await expect(page.locator('.tool-heading use[href$="#tool-audio-waveform"]')).toBeAttached()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(wav)
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.getByAltText('Preview of tone-waveform.png')).toBeVisible()
})

test('native audio decode exports playable WAV or explains a missing MP3 codec', async ({ page }) => {
  await page.goto('/#/tool/audio-convert')
  const mp3 = await readFile(new URL('../fixtures/tone.mp3', import.meta.url))
  await page
    .getByLabel('Choose files', { exact: true })
    .setInputFiles({ name: 'tone.mp3', mimeType: 'audio/mpeg', buffer: mp3 })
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
  const supportedMp4 = await page.evaluate(
    () => !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.42C00A"'),
  )
  const extension = supportedMp4 ? 'mp4' : 'webm'
  const video = {
    name: `clip.${extension}`,
    mimeType: `video/${extension}`,
    buffer: await readFile(new URL(`../fixtures/color-bars.${extension}`, import.meta.url)),
  }
  const choose = async () => {
    await page.getByLabel('Choose files', { exact: true }).setInputFiles(video)
    const preview = page.getByLabel('Preview of ' + video.name)
    await expect(preview).toHaveJSProperty('videoWidth', 64, { timeout: 10_000 })
    await expect(preview).toHaveJSProperty('videoHeight', 48)
    // A change in preview height can move Run between pointerdown and pointerup.
    const heights = await preview.evaluate((loaded: HTMLVideoElement) => {
      const pending = loaded.cloneNode(false) as HTMLVideoElement
      pending.removeAttribute('src')
      loaded.after(pending)
      try {
        return [pending.getBoundingClientRect().height, loaded.getBoundingClientRect().height]
      } finally {
        pending.remove()
      }
    })
    expect(heights[1]).toBeGreaterThan(0)
    expect(heights[1]).toBeCloseTo(heights[0], 0)
  }
  const run = () => page.getByRole('button', { name: 'Run tool' }).click()
  await choose()
  await run()
  await expect(page.getByLabel('Result text')).toHaveValue(/Dimensions: 64 × 48/)
  for (const [id, name, width, height] of [
    ['video-frame', 'frame', 64, 48],
    ['video-thumbnails', 'thumbnails', 960, 360],
  ] as const) {
    await page.goto(`/#/tool/${id}`)
    await expect(page.locator(`.tool-heading use[href$="#tool-${id}"]`)).toBeAttached()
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
    Worker.prototype.postMessage = function (
      message: unknown,
      options?: StructuredSerializeOptions | Transferable[],
    ) {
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
  const canceled = page.getByText('Processing canceled.', { exact: true })
  await expect(canceled).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download tone-convert.wav' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Run tool' }).click()
  // Check immediately. Waiting for the toast to expire would hide a stale cancellation on retry.
  expect(await canceled.count()).toBe(0)
  await expect(page.getByRole('button', { name: 'Download tone-convert.wav' })).toBeVisible()
})

async function readVideoPng(page: import('@playwright/test').Page, name: string, points: number[][]) {
  const button = page.getByRole('button', { name: `Download ${name}`, exact: true })
  const error = page.getByRole('alert')
  await expect(button.or(error)).toBeVisible({ timeout: 23_000 })
  if (await error.isVisible()) throw new Error(await error.innerText())
  const pending = page.waitForEvent('download')
  await button.click()
  const bytes = await readFile((await (await pending).path())!)
  expect(bytes.subarray(0, 8)).toEqual(png.subarray(0, 8))
  return page.evaluate(
    async ({ bytes, points }) => {
      const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
      const canvas = new OffscreenCanvas(image.width, image.height)
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      image.close()
      return {
        width: canvas.width,
        height: canvas.height,
        pixels: points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data)),
      }
    },
    { bytes: Array.from(bytes), points },
  )
}

function expectVideoColor(pixel: number[], color: 'red' | 'blue') {
  const [r, g, b, a] = pixel
  expect(a).toBe(255)
  expect(g).toBeLessThan(55)
  expect(color === 'red' ? r : b).toBeGreaterThan(210)
  expect(color === 'red' ? b : r).toBeLessThan(45)
}

test.describe('MEDIA-02', () => {
  test.use({ serviceWorkers: 'allow' })

  test('default offline contact sheet has four red tiles followed by four blue tiles', async ({
    page,
    context,
  }) => {
    await page.goto('/#/tool/video-thumbnails')
    const ready = page.getByText('Ready offline', { exact: true })
    await expect(ready).toBeVisible({ timeout: 15_000 })
    await context.setOffline(true)
    await page.reload()
    await expect(ready).toBeVisible()
    await page.getByLabel('Choose files', { exact: true }).setInputFiles({
      name: 'audit-red-blue.webm',
      mimeType: 'video/webm',
      buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)),
    })
    await page.getByRole('button', { name: 'Run tool', exact: true }).click()
    const centers = [90, 270].flatMap((y) => [120, 360, 600, 840].map((x) => [x, y]))
    const sheet = await readVideoPng(page, 'audit-red-blue-thumbnails.png', centers)
    expect([sheet.width, sheet.height]).toEqual([960, 360])
    sheet.pixels.forEach((pixel, index) => expectVideoColor(pixel, index < 4 ? 'red' : 'blue'))
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  })
})

test('MEDIA-02 corrupted or blocked canvas reads cannot offer a video PNG', async ({ page }) => {
  await page.addInitScript(() => {
    const original = CanvasRenderingContext2D.prototype.getImageData
    CanvasRenderingContext2D.prototype.getImageData = function (x, y, width, height, settings) {
      if (document.querySelector('.frame-decoder') && x === 0 && y === 0 && width === 1 && height === 1) {
        if (location.hash.endsWith('/video-frame')) throw new DOMException('Blocked', 'SecurityError')
        return new ImageData(new Uint8ClampedArray([24, 132, 119, 69]), 1, 1)
      }
      return original.call(this, x, y, width, height, settings)
    }
  })
  for (const tool of ['video-thumbnails', 'video-frame']) {
    await page.goto('/#/tool/' + tool)
    await expect(page.locator('.tool-heading use[href$="#tool-' + tool + '"]')).toBeAttached()
    await page.getByLabel('Choose files', { exact: true }).setInputFiles({
      name: 'audit-red-blue.webm',
      mimeType: 'video/webm',
      buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)),
    })
    await page.getByRole('button', { name: 'Run tool', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('PNG export stopped')
    await expect(page.locator('button[aria-label^="Download "]')).toHaveCount(0)
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  }
})

for (const mode of ['late duration', 'late size', 'missing duration'] as const) {
  test(`QA-01 WebM decoder with ${mode}`, async ({ page }) => {
    // Keep the real decoder and pixels. Defer only the exposed media property.
    await page.addInitScript((mode) => {
      const size = mode === 'late size'
      const key = size ? 'videoWidth' : 'duration'
      const original = Object.getOwnPropertyDescriptor(
        size ? HTMLVideoElement.prototype : HTMLMediaElement.prototype,
        key,
      )!.get!
      const waiting = new WeakSet<HTMLVideoElement>()
      const released = new WeakSet<HTMLVideoElement>()
      Object.defineProperty(HTMLVideoElement.prototype, key, {
        configurable: true,
        get(this: HTMLVideoElement) {
          if (!this.classList.contains('frame-decoder') || released.has(this)) return original.call(this)
          if (!waiting.has(this)) {
            waiting.add(this)
            document.documentElement.dataset.delayed = key
            if (mode !== 'missing duration')
              window.setTimeout(() => {
                released.add(this)
                this.dispatchEvent(new Event(size ? 'resize' : 'durationchange'))
              }, 150)
          }
          return size ? 0 : Infinity
        },
      })
    }, mode)
    await page.goto('/#/tool/video-frame')
    await page.getByLabel('Choose files', { exact: true }).setInputFiles({
      name: 'audit-red-blue.webm',
      mimeType: 'video/webm',
      buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)),
    })
    await setNumber(page.getByLabel('Frame time (seconds)'), '0.5')
    await page.getByRole('button', { name: 'Run tool' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-delayed', /duration|videoWidth/)
    if (mode === 'missing duration') {
      await expect(page.getByRole('alert')).toContainText('finite duration')
      await expect(page.getByRole('button', { name: /Download .*png/ })).toHaveCount(0)
    } else {
      const output = await readVideoPng(page, 'audit-red-blue-frame.png', [[32, 24]])
      expect([output.width, output.height]).toEqual([64, 48])
      expectVideoColor(output.pixels[0], 'red')
    }
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  })
}

test('U404-001 U404-023 WebM: exact PNG pixels across repeated seeks, boundaries and sheet tiles', async ({
  page,
}) => {
  test.setTimeout(55_000)
  const file = {
    name: 'audit-red-blue.webm',
    mimeType: 'video/webm',
    buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)),
  }
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  for (const [time, color] of [
    ['0', 'red'],
    ['0.5', 'red'],
    ['1.4', 'blue'],
    ['1.8', 'blue'],
    ['1.4', 'blue'],
    ['0.5', 'red'],
    ['2', 'blue'],
  ] as const) {
    await setNumber(page.getByLabel('Frame time (seconds)'), time)
    await page.getByRole('button', { name: 'Run tool' }).click()
    const output = await readVideoPng(page, 'audit-red-blue-frame.png', [
      [32, 24],
      [12, 12],
    ])
    expect([output.width, output.height]).toEqual([64, 48])
    output.pixels.forEach((pixel) => expectVideoColor(pixel, color))
    await expect(page.locator('.frame-decoder')).toHaveCount(0)
  }
  await page.goto('/#/tool/video-thumbnails')
  await expect(page.locator('.tool-heading use[href$="#tool-video-thumbnails"]')).toBeAttached()
  await page.getByLabel('Choose files', { exact: true }).setInputFiles(file)
  for (const [label, value] of [
    ['Thumbnail count', '2'],
    ['Columns', '2'],
    ['Thumbnail width (pixels)', '64'],
  ])
    await setNumber(page.getByLabel(label, { exact: true }), value)
  await page.getByRole('button', { name: 'Run tool' }).click()
  const sheet = await readVideoPng(page, 'audit-red-blue-thumbnails.png', [
    [32, 24],
    [96, 24],
  ])
  expect([sheet.width, sheet.height]).toEqual([128, 48])
  expectVideoColor(sheet.pixels[0], 'red')
  expectVideoColor(sheet.pixels[1], 'blue')
})

for (const [finding, stem, extension] of [
  ['R2-01', 'red-blue-1fps', 'webm'],
  ['R3-01', 'red-blue-vfr', 'mp4'],
]) {
  async function fixture() {
    const name = `${stem}.${extension}`
    return {
      name,
      mimeType: `video/${extension}`,
      buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)),
    }
  }
  test(`${finding} ${stem} downloads respect long frames and the boundary`, async ({ page }, info) => {
    const frames: Record<string, number[]> = {}
    await page.goto('/#/tool/video-frame')
    await page.getByLabel('Choose files', { exact: true }).setInputFiles(await fixture())
    for (const [time, color] of [
      ['0.10', 'red'],
      ['0.75', 'red'],
      ['1.10', 'blue'],
      ['1.75', 'blue'],
      ['0.999', 'red'],
      ['1', 'blue'],
    ] as const) {
      await setNumber(page.getByLabel('Frame time (seconds)'), time)
      await page.getByRole('button', { name: 'Run tool' }).click()
      const output = await readVideoPng(page, `${stem}-frame.png`, [[32, 24]])
      frames[time] = output.pixels[0]
      expect([output.width, output.height]).toEqual([64, 48])
      expectVideoColor(output.pixels[0], color)
    }

    await info.attach('downloaded-png-pixels', {
      body: JSON.stringify({ frames }),
      contentType: 'application/json',
    })
  })

  test(`${finding} ${stem} sheets respect repeated seeks`, async ({ page }, info) => {
    const sheets: Record<number, number[][]> = {}
    await page.goto('/#/tool/video-thumbnails')
    await expect(page.locator('.tool-heading use[href$="#tool-video-thumbnails"]')).toBeAttached()
    await page.getByLabel('Choose files', { exact: true }).setInputFiles(await fixture())
    await setNumber(page.getByLabel('Thumbnail width (pixels)', { exact: true }), '64')
    for (const count of [2, 6]) {
      await setNumber(page.getByLabel('Thumbnail count', { exact: true }), String(count))
      await setNumber(page.getByLabel('Columns', { exact: true }), String(count))
      await page.getByRole('button', { name: 'Run tool' }).click()
      const sheet = await readVideoPng(
        page,
        `${stem}-thumbnails.png`,
        Array.from({ length: count }, (_, index) => [index * 64 + 32, 24]),
      )
      sheets[count] = sheet.pixels
      expect([sheet.width, sheet.height]).toEqual([64 * count, 48])
      sheet.pixels.forEach((pixel, index) => expectVideoColor(pixel, index < count / 2 ? 'red' : 'blue'))
      await expect(page.locator('.frame-decoder')).toHaveCount(0)
    }
    await info.attach('downloaded-png-pixels', {
      body: JSON.stringify({ sheets }),
      contentType: 'application/json',
    })
  })
}

test('U404-001 H.264 pixels when available and bounded fallback without frame callbacks', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLVideoElement.prototype, 'requestVideoFrameCallback', {
      configurable: true,
      value: undefined,
    })
  })
  await page.goto('/#/tool/video-frame')
  const mp4 = await page.evaluate(
    () => !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.42C01E"'),
  )
  const extension = mp4 ? 'mp4' : 'webm'
  test.info().annotations.push({
    type: 'codec',
    description: mp4 ? 'H.264 Baseline via seek/paint fallback' : 'VP9 fallback because H.264 is unavailable',
  })
  const name = `audit-red-blue.${extension}`
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({
    name,
    mimeType: `video/${extension}`,
    buffer: await readFile(new URL(`../fixtures/${name}`, import.meta.url)),
  })
  await setNumber(page.getByLabel('Frame time (seconds)'), '1.4')
  await page.getByRole('button', { name: 'Run tool' }).click()
  expectVideoColor((await readVideoPng(page, 'audit-red-blue-frame.png', [[32, 24]])).pixels[0], 'blue')
})

test('R3-01 a late duplicate presentation cannot confirm a seek, and cancel removes the decoder and URL', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const revoke = URL.revokeObjectURL
    URL.revokeObjectURL = (url) => {
      if (url === document.documentElement.dataset.auditDecoder)
        document.documentElement.dataset.auditRevoked = 'yes'
      revoke(url)
    }
    const requestFrame = HTMLVideoElement.prototype.requestVideoFrameCallback
    const cancelFrame = HTMLVideoElement.prototype.cancelVideoFrameCallback
    const initial = new WeakMap<HTMLVideoElement, number>()
    const sent = new WeakSet<HTMLVideoElement>()
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (callback) {
      if (!initial.has(this) && this.currentTime === 0) {
        return requestFrame.call(this, (now, metadata) => {
          initial.set(this, metadata.presentedFrames)
          callback(now, metadata)
        })
      }
      document.documentElement.dataset.auditDecoder = this.src
      if (sent.has(this)) return 0
      sent.add(this)
      const presentedFrames = initial.get(this) ?? 1
      // A repeated frame with an updated wall-clock time must still be rejected.
      return -window.setTimeout(() => {
        const now = performance.now()
        callback(now, {
          mediaTime: 0,
          presentationTime: now,
          expectedDisplayTime: now,
          width: 64,
          height: 48,
          presentedFrames,
        })
      }, 0)
    }
    HTMLVideoElement.prototype.cancelVideoFrameCallback = function (id) {
      if (id < 0) window.clearTimeout(-id)
      else if (id > 0) cancelFrame.call(this, id)
    }
  })
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({
    name: 'audit-red-blue.webm',
    mimeType: 'video/webm',
    buffer: await readFile(new URL('../fixtures/audit-red-blue.webm', import.meta.url)),
  })
  await setNumber(page.getByLabel('Frame time (seconds)'), '1.4')
  await page.getByRole('button', { name: 'Run tool' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-audit-decoder', /blob:/)
  await page.getByRole('button', { name: 'Cancel processing', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-audit-revoked', 'yes')
  await expect(page.locator('.frame-decoder')).toHaveCount(0)
  await page.getByRole('button', { name: 'Run tool' }).click()
  // The four-second presentation deadline starts after decoding the initial frame.
  await expect(page.getByRole('alert')).toContainText('could not confirm a frame', { timeout: 12_000 })
  await expect(page.getByRole('button', { name: 'Download audit-red-blue-frame.png' })).toHaveCount(0)
})

test('EVO-006 exact new sample survives a compositor tick just before the seek clock', async ({ page }) => {
  await page.addInitScript(() => {
    const request = HTMLVideoElement.prototype.requestVideoFrameCallback
    const clock = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!
    const started = new WeakMap<HTMLVideoElement, number>()
    Object.defineProperty(HTMLVideoElement.prototype, 'currentTime', {
      ...clock,
      set(this: HTMLVideoElement, time: number) {
        started.set(this, performance.now())
        clock.set!.call(this, time)
      },
    })
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (cb) {
      return request.call(this, (now, m) => {
        const begin = started.get(this)
        if (begin !== undefined && m.mediaTime === 1) {
          document.documentElement.dataset.auditTick = 'observed'
          cb(now, { ...m, presentationTime: begin - 0.34, expectedDisplayTime: begin + 16.34 })
        } else cb(now, m)
      })
    }
  })
  await page.goto('/#/tool/video-frame')
  await page.getByLabel('Choose files', { exact: true }).setInputFiles({
    name: 'tick.webm',
    mimeType: 'video/webm',
    buffer: await readFile(new URL('../fixtures/red-blue-1fps.webm', import.meta.url)),
  })
  await setNumber(page.getByLabel('Frame time (seconds)'), '1')
  await page.getByRole('button', { name: 'Run tool' }).click()
  const image = await readVideoPng(page, 'tick-frame.png', [[32, 24]])
  await expect(page.locator('html')).toHaveAttribute('data-audit-tick', 'observed')
  expectVideoColor(image.pixels[0], 'blue')
  await expect(page.locator('.frame-decoder')).toHaveCount(0)
})
