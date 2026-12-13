import { canvas2d } from '../engine/raster'
import { fileSize, number, safeName, stem } from '../engine/validation'
import { readWave, writeWave } from '../engine/wave'
import type { AudioSamples, JobResult, Options, Processor } from '../engine/types'

const peak = (tracks: Float32Array[]) => {
  let highest = 0
  for (const track of tracks) for (const value of track) highest = Math.max(highest, Math.abs(value))
  return highest
}
const gain = (db: number) => 10 ** (db / 20)

function resample(audio: AudioSamples, ratio: number) {
  const count = Math.max(1, Math.round(audio.tracks[0].length / ratio))
  return audio.tracks.map((track) => {
    const output = new Float32Array(count)
    for (let index = 0; index < count; index++) {
      const start = index * ratio
      const first = Math.min(Math.floor(start), track.length - 1)
      if (ratio <= 1) {
        output[index] =
          track[first] + (track[Math.min(first + 1, track.length - 1)] - track[first]) * (start - first)
      } else {
        const end = Math.min(track.length, start + ratio)
        let total = 0
        for (let sample = first; sample < end; sample++) {
          total += track[sample] * (Math.min(sample + 1, end) - Math.max(sample, start))
        }
        output[index] = total / (end - start)
      }
    }
    return output
  })
}

function channelMix(audio: AudioSamples, mode: string) {
  if (mode === 'keep') return audio.tracks
  if (mode === 'stereo' && audio.tracks.length === 2) return audio.tracks
  const mix = new Float32Array(audio.tracks[0].length)
  for (const track of audio.tracks)
    for (let frame = 0; frame < mix.length; frame++) mix[frame] += track[frame] / audio.tracks.length
  return mode === 'stereo' ? [mix, mix] : [mix]
}

function trimSilence(audio: AudioSamples, threshold: number) {
  const loud = (frame: number) => audio.tracks.some((track) => Math.abs(track[frame]) > threshold)
  let start = 0
  let end = audio.tracks[0].length
  while (start < end && !loud(start)) start++
  while (start < end && !loud(end - 1)) end--
  if (start === end) throw new Error('No audio exceeded the silence threshold.')
  return audio.tracks.map((track) => track.subarray(start, end))
}

function adjust(id: string, audio: AudioSamples, options: Options): AudioSamples {
  const { tracks, sampleRate } = audio
  const frames = tracks[0].length
  const duration = frames / sampleRate
  switch (id) {
    case 'audio-convert':
      return audio
    case 'audio-cut': {
      const start = Math.round(number(options.start, 'a start time', 0, duration, false) * sampleRate)
      const end = Math.round(number(options.end, 'an end time', 0, duration, false) * sampleRate)
      if (end <= start) throw new Error('Choose an end time at least one sample after the start.')
      return { sampleRate, tracks: tracks.map((track) => track.subarray(start, end)) }
    }
    case 'audio-compress': {
      const rate = Math.min(sampleRate, number(options.rate, 'a sample rate', 8000, 44100))
      const source = { sampleRate, tracks: channelMix(audio, options.channels) }
      return {
        sampleRate: rate,
        tracks: sampleRate === rate ? source.tracks : resample(source, sampleRate / rate),
      }
    }
    case 'audio-volume': {
      const scale = gain(number(options.gain, 'gain', -60, 30, false))
      return { sampleRate, tracks: tracks.map((track) => track.map((value) => value * scale)) }
    }
    case 'audio-fade': {
      const intro = Math.round(number(options.in, 'fade-in duration', 0, duration, false) * sampleRate)
      const outro = Math.round(number(options.out, 'fade-out duration', 0, duration, false) * sampleRate)
      return {
        sampleRate,
        tracks: tracks.map((track) =>
          track.map((value, frame) => {
            const start = intro ? Math.min(1, frame / intro) : 1
            const end = outro ? Math.min(1, (frames - frame - 1) / outro) : 1
            return value * start * end
          }),
        ),
      }
    }
    case 'audio-speed':
      return {
        sampleRate,
        tracks: resample(audio, number(options.speed, 'a speed multiplier', 0.125, 8, false)),
      }
    case 'audio-normalize': {
      const target = gain(number(options.peak, 'a target peak', -60, 0, false))
      const maximum = peak(tracks)
      return maximum
        ? { sampleRate, tracks: tracks.map((track) => track.map((value) => (value * target) / maximum)) }
        : audio
    }
    case 'audio-silence':
      return {
        sampleRate,
        tracks: trimSilence(audio, gain(number(options.threshold, 'a threshold', -100, 0, false))),
      }
    case 'audio-channels':
      return { sampleRate, tracks: channelMix(audio, options.channels) }
    default:
      throw new Error('Unknown audio utility.')
  }
}

async function waveform(audio: AudioSamples, file: File) {
  const { canvas, context } = canvas2d(1000, 260)
  context.fillStyle = '#eef1ff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = '#2946e8'
  context.beginPath()
  const frames = audio.tracks[0].length
  const middle = canvas.height / 2
  for (let x = 0; x < canvas.width; x++) {
    const start = Math.floor((x * frames) / canvas.width)
    const end = Math.max(start + 1, Math.floor(((x + 1) * frames) / canvas.width))
    let min = 0
    let max = 0
    for (const track of audio.tracks)
      for (let index = start; index < end; index++) {
        min = Math.min(min, track[index])
        max = Math.max(max, track[index])
      }
    context.moveTo(x + 0.5, middle - Math.min(1, max) * (middle - 8))
    context.lineTo(x + 0.5, Math.max(middle + 0.5, middle - Math.max(-1, min) * (middle - 8)))
  }
  context.stroke()
  return new File([await canvas.convertToBlob()], safeName(`${stem(file.name)}-waveform.png`), {
    type: 'image/png',
  })
}

function info(audio: AudioSamples, file: File): JobResult {
  const facts: [string, string][] = [
    ['Duration', `${(audio.tracks[0].length / audio.sampleRate).toFixed(3)} s`],
    ['Sample rate', `${audio.sampleRate} Hz`],
    ['Channels', String(audio.tracks.length)],
    ['Frames', String(audio.tracks[0].length)],
    ['Input size', fileSize(file.size)],
  ]
  return { facts, text: facts.map(([key, value]) => `${key}: ${value}`).join('\n') }
}

export const process: Processor = async (id, { files, options, audio }, report) => {
  const results: File[] = []
  if (id === 'audio-merge') {
    const clips: AudioSamples[] = []
    let total = 0
    for (const [index, file] of files.entries()) {
      const source = audio?.[index] ?? (await readWave(file))
      const first = clips[0]
      if (first && (first.sampleRate !== source.sampleRate || first.tracks.length !== source.tracks.length)) {
        throw new Error('All recordings must use the same sample rate and number of channels.')
      }
      total += source.tracks[0].length
      clips.push(source)
      report(index + 1, files.length + 1)
    }
    const merged = clips[0].tracks.map(() => new Float32Array(total))
    let offset = 0
    for (const clip of clips) {
      clip.tracks.forEach((track, index) => merged[index].set(track, offset))
      offset += clip.tracks[0].length
    }
    const file = writeWave({ sampleRate: clips[0].sampleRate, tracks: merged }, 'merged.wav')
    report(files.length + 1, files.length + 1)
    return { files: [file] }
  }
  for (const [index, file] of files.entries()) {
    const source = audio?.[index] ?? (await readWave(file))
    if (id === 'audio-metadata') return info(source, file)
    if (id === 'audio-waveform') return { files: [await waveform(source, file)] }
    const adjusted = adjust(id, source, options)
    results.push(writeWave(adjusted, safeName(`${stem(file.name)}-${id.slice(6)}.wav`)))
    report(index + 1, files.length)
  }
  return { files: results }
}
