import { expect, test } from 'vitest'
import { readWave, writeWave } from '../../src/engine/wave'
import { process } from '../../src/tools/audio'

const tone = writeWave(
  {
    sampleRate: 8000,
    tracks: [
      Float32Array.from({ length: 8000 }, (_, index) =>
        index < 800 || index >= 7200 ? 0 : 0.5 * Math.sin((index * Math.PI) / 2),
      ),
    ],
  },
  'tone.wav',
)
async function run(id: string, options: Record<string, string>, files = [tone]) {
  const result = await process(id, { files, options }, () => {})
  return result.files ? readWave(result.files[0]) : result.text
}

test('PCM decode and encode preserve duration, channel count and values', async () => {
  const { tracks, sampleRate } = await readWave(tone)
  expect(sampleRate).toBe(8000)
  expect(tracks).toHaveLength(1)
  expect(tracks[0]).toHaveLength(8000)
  expect(tracks[0][801]).toBeCloseTo(0.5, 4)
})

test('audio utilities produce expected samples, rates and channels', async () => {
  const asWave = async (id: string, options: Record<string, string>, files?: File[]) => {
    const result = await run(id, options, files)
    if (!result || typeof result === 'string') throw new Error('Expected audio samples')
    return result
  }
  expect((await asWave('audio-cut', { start: '.25', end: '.5' })).tracks[0]).toHaveLength(2000)
  expect((await asWave('audio-merge', {}, [tone, tone])).tracks[0]).toHaveLength(16000)
  expect((await asWave('audio-speed', { speed: '2' })).tracks[0]).toHaveLength(4000)
  expect((await asWave('audio-silence', { threshold: '-40' })).tracks[0]).toHaveLength(6399)
  expect((await asWave('audio-channels', { channels: 'stereo' })).tracks).toHaveLength(2)
  expect((await asWave('audio-volume', { gain: '6' })).tracks[0][801]).toBeCloseTo(0.9976, 3)
  expect((await asWave('audio-normalize', { peak: '0' })).tracks[0][801]).toBeCloseTo(1, 4)
  expect((await asWave('audio-fade', { in: '.5', out: '.5' })).tracks[0][801]).toBeCloseTo(0.1001, 3)
  const higherRate = writeWave(
    { sampleRate: 16000, tracks: [new Float32Array(16000), new Float32Array(16000)] },
    'stereo.wav',
  )
  const reduced = await asWave('audio-compress', { rate: '8000', channels: 'mono' }, [higherRate])
  expect(reduced.sampleRate).toBe(8000)
  expect(reduced.tracks).toHaveLength(1)
  expect(reduced.tracks[0]).toHaveLength(8000)
  expect(await run('audio-metadata', {})).toContain('Duration: 1.000 s')
})

test('rejects truncated WAV data and invalid trim and merge inputs', async () => {
  await expect(readWave(new File([tone.slice(0, 50)], 'broken.wav'))).rejects.toThrow('truncated')
  await expect(run('audio-cut', { start: '.8', end: '.1' })).rejects.toThrow('end time')
  const second = writeWave({ sampleRate: 44100, tracks: [new Float32Array(1000)] }, 'different.wav')
  await expect(run('audio-merge', {}, [tone, second])).rejects.toThrow('same sample rate')
})
