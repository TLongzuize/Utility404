// Runs in the verifier's page for one synthetic video job. Observe the callbacks
// the decoder already requested, without scheduling new frames or seeks.
export function observeVideo() {
  const events = []
  const video = HTMLVideoElement.prototype
  const clock = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')
  const original = Object.getOwnPropertyDescriptor(video, 'currentTime')
  const request = video.requestVideoFrameCallback
  function record(target, event, detail) {
    if (events.length >= 256 || !target.classList.contains('frame-decoder')) return
    events.push({
      event,
      at: performance.now(),
      currentTime: target.currentTime,
      seeking: target.seeking,
      readyState: target.readyState,
      ...detail,
    })
  }
  const seeked = (event) => record(event.target, 'seeked')
  document.addEventListener('seeked', seeked, true)
  Object.defineProperty(video, 'currentTime', {
    ...clock,
    set(position) {
      record(this, 'set', { position })
      clock.set.call(this, position)
    },
  })
  if (request) {
    video.requestVideoFrameCallback = function (callback) {
      record(this, 'ask')
      return request.call(this, (now, metadata) => {
        const { mediaTime, presentedFrames, presentationTime, expectedDisplayTime } = metadata
        record(this, 'frame', {
          callbackTime: now,
          mediaTime,
          presentedFrames,
          presentationTime,
          expectedDisplayTime,
        })
        callback(now, metadata)
      })
    }
  }
  return () => {
    document.removeEventListener('seeked', seeked, true)
    if (original) Object.defineProperty(video, 'currentTime', original)
    else delete video.currentTime
    if (request) video.requestVideoFrameCallback = request
    return events
  }
}

// Only return fixed categories. Alerts can include file names or input values.
export function videoAlert(message) {
  if (message.includes('blocked or altered the image pixels')) return 'canvas-integrity'
  if (message.includes('could not confirm a frame')) return 'unconfirmed-frame'
  if (message.includes('could not decode or seek')) return 'decode-or-seek'
  if (message.includes('Keep this tab visible so the browser can render')) return 'paint-timeout'
  if (message.includes('Could not export the video frames')) return 'export'
  if (message.includes('canvas capacity')) return 'canvas-capacity'
  if (message.includes('finite duration')) return 'invalid-track'
  return 'other'
}

// audit-red-blue.webm is two seconds long. The default 4 × 2 sheet samples
// the first (red) second across row one and the second (blue) across row two.
export async function readSheet(bytes) {
  const image = await createImageBitmap(
    new Blob([Array.isArray(bytes) ? new Uint8Array(bytes) : bytes], { type: 'image/png' }),
  )
  try {
    const { width, height } = image
    const tiles = []
    if (width === 960 && height === 360) {
      const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
      context.drawImage(image, 0, 0)
      for (const y of [90, 270]) {
        for (const x of [120, 360, 600, 840]) {
          const [r, g, b, a] = context.getImageData(x, y, 1, 1).data
          if (a === 255 && g < 55 && r > 210 && b < 45) tiles.push('red')
          else if (a === 255 && g < 55 && b > 210 && r < 45) tiles.push('blue')
          else tiles.push('other')
        }
      }
    }
    return { width, height, tiles }
  } finally {
    image.close()
  }
}
