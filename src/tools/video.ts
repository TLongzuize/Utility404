import { fileSize, number, safeName, stem } from '../engine/validation'
import type { JobResult, Processor } from '../engine/types'

function waitFor(video: HTMLVideoElement, event: 'loadedmetadata' | 'loadeddata' | 'seeked', signal: AbortSignal, trigger?: () => void) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const clean = () => {
      window.clearTimeout(timer)
      video.removeEventListener(event, success)
      video.removeEventListener('error', fail)
      signal.removeEventListener('abort', abort)
    }
    const success = () => { clean(); resolve() }
    const fail = () => { clean(); reject(new Error('The browser could not decode or seek this video. Try a supported MP4 or WebM file.')) }
    const abort = () => { clean(); reject(signal.reason) }
    const timer = window.setTimeout(fail, 20_000)
    video.addEventListener(event, success, { once: true })
    video.addEventListener('error', fail, { once: true })
    signal.addEventListener('abort', abort, { once: true })
    try { trigger?.() } catch (error) { clean(); reject(error) }
  })
}

async function drawFrame(video: HTMLVideoElement, time: number, signal: AbortSignal, context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  if (Math.abs(video.currentTime - time) > .0001) await waitFor(video, 'seeked', signal, () => { video.currentTime = time })
  if (video.readyState < 2) await waitFor(video, 'loadeddata', signal)
  signal.throwIfAborted()
  context.drawImage(video, x, y, width, height)
}

export const process: Processor = async (id, { files, options }, report, signal) => {
  const cancellation = signal ?? new AbortController().signal
  const file = files[0]
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = id === 'video-metadata' ? 'metadata' : 'auto'
  const url = URL.createObjectURL(file)
  try {
    await waitFor(video, 'loadedmetadata', cancellation, () => { video.src = url })
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) throw new Error('Use a video with a finite duration and a decodable picture track.')
    const { duration, videoWidth, videoHeight } = video
    if (id === 'video-metadata') {
      const container = file.type || 'Unknown'
      const facts: JobResult['facts'] = [
        ['Duration', `${duration.toFixed(3)} s`], ['Dimensions', `${videoWidth} × ${videoHeight}`],
        ['Declared container', container], ['Input size', fileSize(file.size)], ['Decoder', 'Browser video decoder'],
      ]
      return { facts, text: facts.map(([key, value]) => `${key}: ${value}`).join('\n') }
    }
    const sheet = id === 'video-thumbnails'
    if (id !== 'video-frame' && !sheet) throw new Error('Unknown video utility.')
    const count = sheet ? number(options.count, 'a thumbnail count', 1, Number.MAX_SAFE_INTEGER) : 1
    const columns = sheet ? Math.min(count, number(options.columns, 'a column count', 1, Number.MAX_SAFE_INTEGER)) : 1
    const width = sheet ? number(options.width, 'a thumbnail width', 1, Number.MAX_SAFE_INTEGER) : videoWidth
    const height = Math.max(1, Math.round(width * videoHeight / videoWidth))
    const canvas = document.createElement('canvas')
    const expectedWidth = columns * width
    const expectedHeight = Math.ceil(count / columns) * height
    canvas.width = expectedWidth
    canvas.height = expectedHeight
    const context = canvas.getContext('2d')
    if (!context || canvas.width !== expectedWidth || canvas.height !== expectedHeight) throw new Error('The selected dimensions exceed this browser’s canvas capacity.')
    context.fillStyle = '#111827'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (let index = 0; index < count; index++) {
      const time = sheet ? duration * (index + .5) / count : number(options.seconds, 'a time within the video', 0, duration, false)
      // The exact end time can seek past the final decoded frame.
      const position = Math.min(time, Math.max(0, duration - .001))
      await drawFrame(video, position, cancellation, context, (index % columns) * width, Math.floor(index / columns) * height, width, height)
      report(index + 1, count)
    }
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not export the video frames. Try smaller dimensions.')), 'image/png'))
    cancellation.throwIfAborted()
    return { files: [new File([blob], safeName(`${stem(file.name)}-${sheet ? 'thumbnails' : 'frame'}.png`), { type: 'image/png' })] }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
