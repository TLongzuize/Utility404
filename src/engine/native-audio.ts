import { abortable } from './abort'
import { isWave } from './wave'
import type { Job, AudioSamples } from './types'
import { checkMemory } from './memory'
import { userError } from './messages'

export async function prepareAudio(job: Job, signal: AbortSignal): Promise<Job> {
  const native: (AudioSamples | null)[] = []
  let context: AudioContext | undefined
  let decoded = 0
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
      if (typeof AudioContext === 'undefined')
        throw new Error('Browser-native audio decoding is unavailable. Try a PCM WAV input.')
      context ??= new AudioContext()
      let buffer: AudioBuffer
      try {
        const bytes = await file.arrayBuffer()
        signal.throwIfAborted()
        buffer = await abortable(context.decodeAudioData(bytes), signal)
        signal.throwIfAborted()
      } catch {
        signal.throwIfAborted()
        throw userError(
          'Cannot decode {file}. This browser does not recognize the recording codec or the file is damaged.',
          { file: file.name },
        )
      }
      const bytes = buffer.length * buffer.numberOfChannels * 4
      decoded += bytes
      checkMemory(decoded + bytes * 2)
      native.push({
        sampleRate: buffer.sampleRate,
        tracks: Array.from({ length: buffer.numberOfChannels }, (_, index) =>
          buffer.getChannelData(index).slice(),
        ),
      })
    }
  } finally {
    signal.removeEventListener('abort', close)
    close()
  }
  return { ...job, audio: native }
}
