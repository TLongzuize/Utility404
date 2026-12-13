// Only embed a simple 8-bit, single-scan baseline JPEG. Fall back to the
// orientation-aware raster path for EXIF, custom profiles, comments, multiple
// scans, thumbnails or trailing data. No camera metadata is carried across.
export async function plainJpeg(data: Uint8Array) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (data[0] !== 255 || data[1] !== 216) return false
  let baseline = false
  for (let i = 2; i + 4 <= data.length;) {
    if (data[i] !== 255) return false
    const marker = data[i + 1]
    const length = view.getUint16(i + 2)
    if (length < 2 || i + 2 + length > data.length) return false
    if (marker === 224) {
      if (
        length !== 16 ||
        view.getUint32(i + 4) !== 0x4a464946 ||
        data[i + 8] !== 0 ||
        data[i + 16] ||
        data[i + 17]
      )
        return false
    } else if (marker === 226 && length === 472) {
      // Pinned sRGB APP2 segment from Chromium canvas. Other profiles may
      // contain private fields or require a color conversion.
      const hash = await crypto.subtle.digest('SHA-256', data.slice(i, i + length + 2))
      const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
      if (hex !== 'f47e7d60d3b19f2dd03dd94389d6a19b9b6b06b0524aa2304e7e481e935fddb1') return false
    } else if (marker === 192) {
      if (baseline || length < 11 || data[i + 4] !== 8 || ![1, 3].includes(data[i + 9])) return false
      baseline = true
    } else if (marker === 218 && baseline) {
      for (let j = i + 2 + length; j < data.length; j++) {
        if (data[j] !== 255) continue
        const code = data[++j]
        if (code === 217) return j === data.length - 1
        if (code !== 0 && !(code >= 208 && code <= 215)) return false
      }
      return false
    } else if (![196, 219, 221].includes(marker)) return false
    i += 2 + length
  }
  return false
}
