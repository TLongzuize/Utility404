import { abortable } from './abort'
import { isWave } from './wave'
import type { Job, AudioSamples } from './types'

export async function prepareAudio(job: Job, signal: AbortSignal): Promise<Job> {
  const native: (AudioSamples | null)[] = []
  let context: AudioContext | undefined
  const close = () => {
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }
  signal.addEventListener('abort', close, { once: true })
  try {
    for (const file of job.files) {
      signal.throwIfAborted()
      if (await isWave(file)) {
        native.push(null)
        continue
      }
      if (typeof AudioContext === 'undefined') throw new Error('Browser-native audio decoding is unavailable. Try a PCM WAV input.')
      context ??= new AudioContext()
      try {
        const bytes = await file.arrayBuffer()
        signal.throwIfAborted()
        const buffer = await abortable(context.decodeAudioData(bytes), signal)
        signal.throwIfAborted()
        native.push({ sampleRate: buffer.sampleRate, tracks: Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index).slice()) })
      } catch (error) {
        signal.throwIfAborted()
        throw new Error(`Cannot decode ${file.name}. This browser does not recognize the recording codec or the file is damaged.`, { cause: error })
      }
    }
  } finally {
    signal.removeEventListener('abort', close)
    close()
  }
  return { ...job, audio: native }
}
