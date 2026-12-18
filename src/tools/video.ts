import { fileSize, number, safeName, stem } from '../engine/validation'
import type { JobResult, Processor } from '../engine/types'
import { userError } from '../engine/messages'
import { checkMemory } from '../engine/memory'

const decodeError = () =>
  new Error('The browser could not decode or seek this video. Try a supported MP4 or WebM file.')

function waitFor(
  video: HTMLVideoElement,
  event: 'loadedmetadata' | 'loadeddata' | 'seeked',
  signal: AbortSignal,
  trigger?: () => void,
) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const clean = () => {
      window.clearTimeout(timer)
      video.removeEventListener(event, success)
      video.removeEventListener('error', fail)
      signal.removeEventListener('abort', abort)
    }
    const success = () => {
      clean()
      resolve()
    }
    const fail = () => {
      clean()
      reject(decodeError())
    }
    const abort = () => {
      clean()
      reject(signal.reason)
    }
    const timer = window.setTimeout(fail, 20_000)
    video.addEventListener(event, success, { once: true })
    video.addEventListener('error', fail, { once: true })
    signal.addEventListener('abort', abort, { once: true })
    try {
      trigger?.()
    } catch (error) {
      clean()
      reject(error)
    }
  })
}

function usableMetadata(video: HTMLVideoElement) {
  return (
    Number.isFinite(video.duration) && video.duration > 0 && video.videoWidth > 0 && video.videoHeight > 0
  )
}

// The decoder may present a frame before duration and size have settled.
// Only wait on the exceptional path. Never infer a duration from the requested time.
function settleFrameMetadata(video: HTMLVideoElement, signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const events = ['durationchange', 'resize', 'loadeddata', 'canplay']
    const clean = () => {
      clearTimeout(timer)
      for (const event of events) video.removeEventListener(event, check)
      video.removeEventListener('error', fail)
      signal.removeEventListener('abort', abort)
    }
    const finish = () => {
      clean()
      resolve()
    }
    const check = () => {
      if (usableMetadata(video)) finish()
    }
    const fail = () => {
      clean()
      reject(decodeError())
    }
    const abort = () => {
      clean()
      reject(signal.reason)
    }
    const timer = window.setTimeout(finish, 2000)
    for (const event of events) video.addEventListener(event, check)
    video.addEventListener('error', fail)
    signal.addEventListener('abort', abort)
  })
}

async function drawFrame(
  video: HTMLVideoElement,
  time: number,
  previousFrame: Presentation | undefined,
  signal: AbortSignal,
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitFor(video, 'loadeddata', signal)
  // Let the paused decoder present the loaded or previously sought frame before
  // arming the next seek. Its pending presentation must not confirm the new seek.
  await paintFrames(signal)
  let confirmed = false
  if (Math.abs(video.currentTime - time) > 0.0001) {
    if (previousFrame !== undefined) {
      previousFrame = await seekFrame(video, time, previousFrame, signal)
      confirmed = true
    } else {
      await waitFor(video, 'seeked', signal, () => {
        video.currentTime = time
      })
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await waitFor(video, 'loadeddata', signal)
      // Allow browsers without a presentation callback to paint the completed seek.
      await paintFrames(signal)
      if (Math.abs(video.currentTime - time) > 0.01) throw ambiguousFrame(time)
    }
  }
  signal.throwIfAborted()
  if (video.seeking || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) throw ambiguousFrame(time)
  context.clearRect(x, y, width, height)
  context.drawImage(video, x, y, width, height)
  if (
    !confirmed &&
    context.getImageData(x + Math.floor(width / 2), y + Math.floor(height / 2), 1, 1).data[3] === 0
  ) {
    throw ambiguousFrame(time)
  }
  return previousFrame
}

function checkBackground(context: CanvasRenderingContext2D) {
  try {
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    // Allow minor rounding of the opaque #111827 background.
    if (a >= 253 && Math.abs(r - 17) <= 2 && Math.abs(g - 24) <= 2 && Math.abs(b - 39) <= 2) return
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error
  }
  throw userError(
    'The browser blocked or altered the image pixels. PNG export stopped to avoid an incorrect file. Try another browser.',
  )
}

const ambiguousFrame = (time: number) =>
  userError(
    'The browser could not confirm a frame near {time} seconds. Keep this tab visible and try a nearby time or a different video encoding.',
    { time: time.toFixed(3) },
  )

async function seekFrame(
  video: HTMLVideoElement,
  time: number,
  previousFrame: Presentation,
  signal: AbortSignal,
) {
  const deadline = performance.now() + 4000
  const seek = async (position: number) => {
    const frame = await waitForPresentation(video, { time, deadline, previousFrame, position }, signal)
    previousFrame = frame
    return frame.mediaTime
  }
  const atOrBefore = (mediaTime: number) => mediaTime <= time + 0.0001
  if (atOrBefore(await seek(time))) return previousFrame

  // Some decoders seek to the next sample between sparse timestamps. Find the
  // closest earlier seek whose presentation still belongs at or before the target.
  let earlier = 0
  let later = time
  let position = time
  while (later - earlier > 0.001) {
    position = (earlier + later) / 2
    if (atOrBefore(await seek(position))) earlier = position
    else later = position
  }
  if (position !== earlier && !atOrBefore(await seek(earlier))) throw ambiguousFrame(time)
  return previousFrame
}

type Presentation = Pick<
  VideoFrameCallbackMetadata,
  'presentedFrames' | 'mediaTime' | 'presentationTime' | 'expectedDisplayTime'
>

// Keep the preceding presentation on this paused decoder. Firefox can round
// performance.now() forward while both compositor stamps stay on a finer clock.
export function freshPresentation(
  sample: Presentation,
  previous: Presentation | number,
  started: number,
  position?: number,
  callbackTime?: number,
) {
  const count = typeof previous === 'number' ? previous : previous.presentedFrames
  if (
    !Number.isFinite(sample.mediaTime) ||
    !Number.isFinite(sample.presentedFrames) ||
    sample.presentedFrames <= count
  )
    return false
  if (position === undefined) return true
  if (!Number.isFinite(sample.presentationTime) || !Number.isFinite(position) || !Number.isFinite(started))
    return false
  if (sample.presentationTime >= started) return true
  if (!Number.isFinite(sample.expectedDisplayTime) || Math.abs(sample.mediaTime - position) > 0.0001)
    return false
  if (sample.expectedDisplayTime >= started) return true

  // If the callback's own tick predates its registration on the JS clock,
  // compare within the compositor clock instead. Only a frame presented on
  // that tick and advancing both timelines can qualify. finish() still checks
  // seeked, current data and the playhead.
  return (
    typeof previous !== 'number' &&
    sample.presentationTime === callbackTime &&
    sample.expectedDisplayTime >= sample.presentationTime &&
    sample.presentationTime > previous.presentationTime &&
    sample.mediaTime > previous.mediaTime + 0.0001
  )
}

function waitForPresentation(
  video: HTMLVideoElement,
  {
    time,
    deadline,
    previousFrame,
    position,
  }: {
    time: number
    deadline: number
    previousFrame: Presentation | 0
    position?: number
  },
  signal: AbortSignal,
) {
  signal.throwIfAborted()
  const remaining = deadline - performance.now()
  if (remaining <= 0) throw ambiguousFrame(time)
  return new Promise<VideoFrameCallbackMetadata>((resolve, reject) => {
    let started = Infinity
    let frame = 0
    let presentation: VideoFrameCallbackMetadata | undefined
    let seeked = position === undefined
    const clean = () => {
      clearTimeout(timeout)
      video.cancelVideoFrameCallback(frame)
      video.removeEventListener('error', onError)
      video.removeEventListener('seeked', onSeeked)
      video.removeEventListener('loadeddata', finish)
      video.removeEventListener('canplay', finish)
      signal.removeEventListener('abort', abort)
    }
    const fail = () => {
      clean()
      reject(ambiguousFrame(time))
    }
    const onError = () => {
      clean()
      reject(position === undefined ? decodeError() : ambiguousFrame(time))
    }
    const abort = () => {
      clean()
      reject(signal.reason)
    }
    const finish = () => {
      if (!seeked || !presentation || video.seeking || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA)
        return
      if (position !== undefined && Math.abs(video.currentTime - position) > 0.01) return
      clean()
      resolve(presentation)
    }
    const onSeeked = () => {
      seeked = true
      finish()
    }
    const observe: VideoFrameRequestCallback = (now, metadata) => {
      // An initial or previously presented frame can report a fresh wall-clock
      // time. Count only newer frames, and wait for the matching seek to finish.
      if (freshPresentation(metadata, previousFrame, started, position, now)) presentation = metadata
      frame = video.requestVideoFrameCallback(observe)
      finish()
    }
    const timeout = window.setTimeout(fail, remaining)
    video.addEventListener('error', onError, { once: true })
    if (position !== undefined) video.addEventListener('seeked', onSeeked, { once: true })
    video.addEventListener('loadeddata', finish)
    video.addEventListener('canplay', finish)
    signal.addEventListener('abort', abort, { once: true })
    try {
      frame = video.requestVideoFrameCallback(observe)
      started = performance.now()
      if (position !== undefined) video.currentTime = position
    } catch {
      fail()
    }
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
    const abort = () => {
      clean()
      reject(signal.reason)
    }
    const timeout = window.setTimeout(() => {
      clean()
      reject(new Error('Keep this tab visible so the browser can render the video frame, then retry.'))
    }, 2000)
    signal.addEventListener('abort', abort, { once: true })
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        clean()
        resolve()
      })
    })
  })
}

function ebmlField(bytes: Uint8Array, offset: number, size: boolean) {
  const first = bytes[offset] ?? 0
  if (!first) return
  const length = Math.clz32(first) - 23
  if (length > (size ? 6 : 4) || offset + length > bytes.length) return
  let value = size ? first & (0xff >> length) : first
  for (let index = 1; index < length; index++) value = value * 256 + bytes[offset + index]
  return { value, end: offset + length }
}

export async function videoContainer(file: Blob) {
  const bytes = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
  const text = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end))
  if (bytes.length >= 16 && text(4, 8) === 'ftyp' && new DataView(bytes.buffer).getUint32(0) >= 16) {
    if (text(8, 12) === 'qt  ') return 'QuickTime (MOV)'
    if (/^(?:isom|iso[2-9]|mp4[12]|avc1|dash|M4V )$/.test(text(8, 12))) return 'ISO Base Media (MP4 family)'
    return 'ISO Base Media (other brand)'
  }
  if (ebmlField(bytes, 0, false)?.value === 0x1a45dfa3) {
    const header = ebmlField(bytes, 4, true)
    if (header && header.end + header.value <= bytes.length) {
      for (let offset = header.end; offset < header.end + header.value;) {
        const id = ebmlField(bytes, offset, false)
        const size = id && ebmlField(bytes, id.end, true)
        if (!size || size.end + size.value > header.end + header.value) break
        if (id?.value === 0x4282) {
          const name = text(size.end, size.end + size.value)
          if (name === 'webm') return 'WebM'
          if (name === 'matroska') return 'Matroska'
          break
        }
        offset = size.end + size.value
      }
    }
  }
  return 'Unknown'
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
    let previousFrame: Presentation | undefined
    if (id !== 'video-metadata' && typeof video.requestVideoFrameCallback === 'function') {
      // Observe the initial frame before any seek can confuse it with a new frame.
      video.src = url
      previousFrame = await waitForPresentation(
        video,
        { time: 0, deadline: performance.now() + 20_000, previousFrame: 0 },
        cancellation,
      )
    } else
      await waitFor(video, 'loadedmetadata', cancellation, () => {
        video.src = url
      })
    if (id !== 'video-metadata' && !usableMetadata(video)) await settleFrameMetadata(video, cancellation)
    if (!usableMetadata(video))
      throw new Error('Use a video with a finite duration and a decodable picture track.')
    const { duration, videoWidth, videoHeight } = video
    if (id === 'video-metadata') {
      const facts: JobResult['facts'] = [
        ['Duration', `${duration.toFixed(3)} s`],
        ['Dimensions', `${videoWidth} × ${videoHeight}`],
        ['Container (file header)', await videoContainer(file)],
        ['Declared MIME type', file.type || 'Unavailable'],
        ['Codec', 'Unknown (not exposed by the browser decoder)'],
        ['Input size', fileSize(file.size)],
      ]
      return { facts, text: facts.map(([key, value]) => `${key}: ${value}`).join('\n') }
    }
    const sheet = id === 'video-thumbnails'
    if (id !== 'video-frame' && !sheet) throw new Error('Unknown video utility.')
    const count = sheet ? number(options.count, 'a thumbnail count', 1, Number.MAX_SAFE_INTEGER) : 1
    const columns = sheet
      ? Math.min(count, number(options.columns, 'a column count', 1, Number.MAX_SAFE_INTEGER))
      : 1
    const width = sheet ? number(options.width, 'a thumbnail width', 1, Number.MAX_SAFE_INTEGER) : videoWidth
    const height = Math.max(1, Math.round((width * videoHeight) / videoWidth))
    canvas = document.createElement('canvas')
    const expectedWidth = columns * width
    const expectedHeight = Math.ceil(count / columns) * height
    checkMemory(expectedWidth * expectedHeight * 12 + videoWidth * videoHeight * 12)
    canvas.width = expectedWidth
    canvas.height = expectedHeight
    const context = canvas.getContext('2d')
    if (!context || canvas.width !== expectedWidth || canvas.height !== expectedHeight)
      throw new Error('The selected dimensions exceed this browser’s canvas capacity.')
    context.fillStyle = '#111827'
    context.fillRect(0, 0, canvas.width, canvas.height)
    // Some browser privacy modes replace canvas output with noise, even in
    // a valid PNG. Check only the known background, before drawing user data.
    checkBackground(context)
    for (let index = 0; index < count; index++) {
      const time = sheet
        ? (duration * (index + 0.5)) / count
        : number(options.seconds, 'a time within the video', 0, duration, false)
      // The exact end time can seek past the final decoded frame.
      const position = Math.min(time, Math.max(0, duration - 0.001))
      previousFrame = await drawFrame(
        video,
        position,
        previousFrame,
        cancellation,
        context,
        (index % columns) * width,
        Math.floor(index / columns) * height,
        width,
        height,
      )
      report(index + 1, count)
    }
    const rendered = canvas
    const blob = await new Promise<Blob>((resolve, reject) =>
      rendered.toBlob(
        (value) =>
          value
            ? resolve(value)
            : reject(new Error('Could not export the video frames. Try smaller dimensions.')),
        'image/png',
      ),
    )
    cancellation.throwIfAborted()
    return {
      files: [
        new File([blob], safeName(`${stem(file.name)}-${sheet ? 'thumbnails' : 'frame'}.png`), {
          type: 'image/png',
        }),
      ],
    }
  } finally {
    if (canvas) canvas.width = canvas.height = 0
    video.removeAttribute('src')
    video.load()
    video.remove()
    URL.revokeObjectURL(url)
  }
}
