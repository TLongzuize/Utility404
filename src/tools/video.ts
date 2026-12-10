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
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitFor(video, 'loadeddata', signal)
  let confirmed = false
  if (Math.abs(video.currentTime - time) > .0001) {
    if (typeof video.requestVideoFrameCallback === 'function') {
      await presentSeek(video, time, signal)
      confirmed = true
    }
    else {
      await waitFor(video, 'seeked', signal, () => { video.currentTime = time })
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitFor(video, 'loadeddata', signal)
      // Allow browsers without a presentation callback to paint the completed seek.
      await paintFrames(signal)
    }
  } else await paintFrames(signal)
  signal.throwIfAborted()
  if (video.seeking || Math.abs(video.currentTime - time) > .01) throw ambiguousFrame(time)
  context.clearRect(x, y, width, height)
  context.drawImage(video, x, y, width, height)
  if (!confirmed && context.getImageData(x + Math.floor(width / 2), y + Math.floor(height / 2), 1, 1).data[3] === 0) {
    throw ambiguousFrame(time)
  }
}

const ambiguousFrame = (time: number) => new Error(`The browser could not confirm a frame near ${time.toFixed(3)} seconds. Keep this tab visible and try a nearby time or a different video encoding.`)

function presentSeek(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const started = performance.now()
    let frame = 0
    let presented = false
    const clean = () => {
      clearTimeout(timeout)
      video.cancelVideoFrameCallback(frame)
      video.removeEventListener('error', fail)
      video.removeEventListener('seeked', finish)
      signal.removeEventListener('abort', abort)
    }
    const fail = () => { clean(); reject(ambiguousFrame(time)) }
    const abort = () => { clean(); reject(signal.reason) }
    const finish = () => {
      if (!presented || video.seeking || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || Math.abs(video.currentTime - time) > .01) return
      clean()
      resolve()
    }
    const observe: VideoFrameRequestCallback = (_, metadata) => {
      presented = metadata.presentationTime >= started && metadata.mediaTime >= time - .25 && metadata.mediaTime <= time + .01
      frame = video.requestVideoFrameCallback(observe)
      finish()
    }
    const timeout = window.setTimeout(fail, 4000)
    video.addEventListener('error', fail, { once: true })
    video.addEventListener('seeked', finish, { once: true })
    signal.addEventListener('abort', abort, { once: true })
    try {
      frame = video.requestVideoFrameCallback(observe)
      video.currentTime = time
    } catch { fail() }
  })
}

function paintFrames(signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    let frame = 0
    const clean = () => {
      clearTimeout(timeout)
      cancelAnimationFrame(frame)
      signal.removeEventListener('abort', abort)
    }
    const abort = () => { clean(); reject(signal.reason) }
    const timeout = window.setTimeout(() => {
      clean()
      reject(new Error('Keep this tab visible so the browser can render the video frame, then retry.'))
    }, 2000)
    signal.addEventListener('abort', abort, { once: true })
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { clean(); resolve() }) })
  })
}

export const process: Processor = async (id, { files, options }, report, signal) => {
  const cancellation = signal ?? new AbortController().signal
  const file = files[0]
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = id === 'video-metadata' ? 'metadata' : 'auto'
  if (id !== 'video-metadata') {
    // A video participating in layout can deliver presentation callbacks while paused.
    video.className = 'frame-decoder'
    video.setAttribute('aria-hidden', 'true')
    document.body.append(video)
  }
  let canvas: HTMLCanvasElement | undefined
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
    canvas = document.createElement('canvas')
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
      // Let the compositor finish this frame before requesting the next seek.
      if (index + 1 < count) await paintFrames(cancellation)
    }
    const rendered = canvas
    const blob = await new Promise<Blob>((resolve, reject) => rendered.toBlob(value => value ? resolve(value) : reject(new Error('Could not export the video frames. Try smaller dimensions.')), 'image/png'))
    cancellation.throwIfAborted()
    return { files: [new File([blob], safeName(`${stem(file.name)}-${sheet ? 'thumbnails' : 'frame'}.png`), { type: 'image/png' })] }
  } finally {
    if (canvas) canvas.width = canvas.height = 0
    video.removeAttribute('src')
    video.load()
    video.remove()
    URL.revokeObjectURL(url)
  }
}
