import type { AudioSamples } from './types'

const word = (view: DataView, offset: number) =>
  String.fromCharCode(...new Uint8Array(view.buffer, offset, 4))
export async function isWave(file: File) {
  if (file.size < 12) return false
  const head = new DataView(await file.slice(0, 12).arrayBuffer())
  return word(head, 0) === 'RIFF' && word(head, 8) === 'WAVE'
}

export async function readWave(file: File): Promise<AudioSamples> {
  if (!(await isWave(file))) throw new Error('Choose a valid RIFF WAVE recording.')
  const view = new DataView(await file.arrayBuffer())
  const size = view.getUint32(4, true) + 8
  if (size > view.byteLength) throw new Error('The WAV container is truncated.')
  let format = -1
  let data = -1
  let length = 0
  let formatLength = 0
  for (let offset = 12; offset + 8 <= size;) {
    const label = word(view, offset)
    const chunk = view.getUint32(offset + 4, true)
    if (chunk > size - offset - 8) throw new Error('The WAV recording has a truncated chunk.')
    if (label === 'fmt ' && format < 0) {
      format = offset + 8
      formatLength = chunk
    }
    if (label === 'data' && data < 0) {
      data = offset + 8
      length = chunk
    }
    offset += 8 + chunk + (chunk % 2)
  }
  if (format < 0 || formatLength < 16 || data < 0 || length === 0)
    throw new Error('The recording has no usable WAV format or sample data.')
  let codec = view.getUint16(format, true)
  if (codec === 0xfffe && formatLength >= 40) {
    const guid = new Uint8Array(view.buffer, format + 26, 14)
    const baseGuid = [0, 0, 0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113]
    if (
      baseGuid.every((value, index) => guid[index] === value) &&
      view.getUint16(format + 18, true) === view.getUint16(format + 14, true)
    )
      codec = view.getUint16(format + 24, true)
  }
  const channels = view.getUint16(format + 2, true)
  const sampleRate = view.getUint32(format + 4, true)
  const stride = view.getUint16(format + 12, true)
  const bits = view.getUint16(format + 14, true)
  if (!(codec === 1 && [8, 16, 24, 32].includes(bits)) && !(codec === 3 && bits === 32))
    throw new Error('This WAV codec is unsupported. Use PCM or 32-bit float WAV.')
  if (!channels || !sampleRate || stride !== (channels * bits) / 8 || length % stride)
    throw new Error('The recording has inconsistent WAV sample information.')
  const frames = length / stride
  const tracks = Array.from({ length: channels }, () => new Float32Array(frames))
  for (let frame = 0; frame < frames; frame++) {
    for (let channel = 0; channel < channels; channel++) {
      const offset = data + frame * stride + (channel * bits) / 8
      const value =
        codec === 3
          ? view.getFloat32(offset, true)
          : bits === 8
            ? (view.getUint8(offset) - 128) / 128
            : bits === 16
              ? view.getInt16(offset, true) / 32768
              : bits === 24
                ? (view.getUint8(offset) | (view.getInt16(offset + 1, true) << 8)) / 8388608
                : view.getInt32(offset, true) / 2147483648
      tracks[channel][frame] = Number.isFinite(value) ? value : 0
    }
  }
  return { tracks, sampleRate }
}

export function writeWave(audio: AudioSamples, name: string) {
  const { tracks, sampleRate } = audio
  const dataSize = 2 * tracks.length * tracks[0].length
  if (
    dataSize > 0xffffffff - 36 ||
    sampleRate * tracks.length * 2 > 0xffffffff ||
    tracks.length * 2 > 0xffff
  ) {
    throw new Error('These samples exceed the capacity of a standard PCM WAV file.')
  }
  const payload = new ArrayBuffer(44 + dataSize)
  const view = new DataView(payload)
  for (const [offset, value] of [
    [0, 'RIFF'],
    [8, 'WAVE'],
    [12, 'fmt '],
    [36, 'data'],
  ] as const) {
    new Uint8Array(payload, offset, 4).set(new TextEncoder().encode(value))
  }
  view.setUint32(4, dataSize + 36, true)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, tracks.length, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * tracks.length * 2, true)
  view.setUint16(32, tracks.length * 2, true)
  view.setUint16(34, 16, true)
  view.setUint32(40, dataSize, true)
  let offset = 44
  for (let index = 0; index < tracks[0].length; index++) {
    for (const track of tracks) {
      const sample = Math.min(1, Math.max(-1, track[index]))
      view.setInt16(offset, Math.round(sample < 0 ? sample * 32768 : sample * 32767), true)
      offset += 2
    }
  }
  return new File([payload], name, { type: 'audio/wav' })
}
