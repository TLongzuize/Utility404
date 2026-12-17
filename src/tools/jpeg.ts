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

// Only inspect IFD0 in one bounded Exif segment. Mirroring, malformed tags,
// other profiles and unsupported streams keep the orientation-aware raster path.
function rotation(tiff: DataView) {
  if (tiff.byteLength < 10) return
  const order = tiff.getUint16(0)
  if (order !== 0x4949 && order !== 0x4d4d) return
  const le = order === 0x4949
  if (tiff.getUint16(2, le) !== 42) return
  const offset = tiff.getUint32(4, le)
  if (offset < 8 || offset + 2 > tiff.byteLength) return
  const count = tiff.getUint16(offset, le)
  if (offset + 2 + 12 * count + 4 > tiff.byteLength) return
  let angle: number | undefined
  for (let i = 0; i < count; i++) {
    const tag = offset + 2 + 12 * i
    if (tiff.getUint16(tag, le) !== 274) continue
    if (angle !== undefined || tiff.getUint16(tag + 2, le) !== 3 || tiff.getUint32(tag + 4, le) !== 1) return
    const value = tiff.getUint16(tag + 8, le)
    if (value === 1) angle = 0
    else if (value === 3) angle = 180
    else if (value === 6) angle = -90
    else if (value === 8) angle = 90
    else return
  }
  return angle ?? 0
}

export async function pdfJpeg(data: Uint8Array) {
  if (await plainJpeg(data)) return { data, angle: 0 }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (data.length < 12 || view.getUint16(0) !== 0xffd8) return
  const start = view.getUint16(2) === 0xffe0 ? 4 + view.getUint16(4) : 2
  if (
    start + 10 > data.length ||
    view.getUint16(start) !== 0xffe1 ||
    view.getUint32(start + 4) !== 0x45786966 ||
    view.getUint16(start + 8) !== 0
  )
    return
  const end = start + 2 + view.getUint16(start + 2)
  if (end <= start + 10 || end > data.length) return
  const angle = rotation(new DataView(data.buffer, data.byteOffset + start + 10, end - start - 10))
  if (angle === undefined) return
  const clean = new Uint8Array(data.length - end + start)
  clean.set(data.subarray(0, start))
  clean.set(data.subarray(end), start)
  if (await plainJpeg(clean)) return { data: clean, angle }
}
