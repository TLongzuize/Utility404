import type { Tool } from '../engine/types'
import { numeric, packTool, select } from './manifests'

const audioFormats = ['PCM WAV', 'Browser-decodable MP3, AAC or Ogg']
const audioFile = { accept: 'audio/*,.wav,.mp3,.m4a,.aac,.ogg,.flac', min: 1, batch: true }
const time = (id: string, label: string, initial = 0) => numeric(id, label, initial, 0, undefined, 'any')
const audio = (details: Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>) =>
  packTool('audio', {
    category: 'audio',
    workflowFiles: 'per-input',
    icon: 'audio',
    inputFormats: audioFormats,
    outputFormats: ['PCM16 WAV'],
    files: audioFile,
    validation: 'Rejects invalid WAV structures and codecs the browser cannot decode.',
    browser: 'PCM runs in a module worker. Other formats depend on Web Audio codec support.',
    limitations:
      'Decoded samples are held in memory. Output is PCM16 WAV with no original tags. Non-WAV streams use the browser audio context sample rate.',
    ...details,
  })

const videoFormat = ['Browser-decodable MP4', 'WebM']
const videoFile = { accept: 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov', min: 1, max: 1 }
const video = (details: Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>) =>
  packTool('video', {
    category: 'video',
    icon: 'video',
    inputFormats: videoFormat,
    outputFormats: ['PNG'],
    files: videoFile,
    validation: 'Validates the file using the browser’s local video decoder.',
    browser: 'Requires a browser that can decode the selected video and draw it to canvas.',
    limitations:
      'Decoding depends on installed codecs. Frames are selected using the browser’s seek precision.',
    ...details,
  })

export const mediaTools = [
  audio({
    id: 'audio-convert',
    name: 'Audio to WAV',
    description: 'Decode supported recordings and export PCM WAV.',
  }),
  audio({
    id: 'audio-cut',
    name: 'Audio Cutter',
    description: 'Keep an exact time range from each recording.',
    fields: [time('start', 'Start (seconds)'), time('end', 'End (seconds)', 1)],
  }),
  audio({
    id: 'audio-merge',
    workflowFiles: 'one',
    name: 'Audio Merger',
    description: 'Join recordings with matching sample rates and channels.',
    files: { ...audioFile, min: 2, batch: false },
  }),
  audio({
    id: 'audio-compress',
    name: 'Reduce WAV Size',
    description: 'Downsample audio and optionally mix it to mono for a smaller PCM file.',
    fields: [
      select('rate', 'Maximum sample rate', ['8000', '12000', '16000', '22050', '32000', '44100'], '22050'),
      select('channels', 'Channels', [
        ['keep', 'Keep existing'],
        ['mono', 'Mix to mono'],
      ]),
    ],
    limitations:
      'Lower sample rates reduce frequency detail. PCM output can be larger than an already compressed source such as MP3.',
  }),
  audio({
    id: 'audio-volume',
    name: 'Audio Volume',
    description: 'Increase or decrease audio gain in decibels.',
    fields: [numeric('gain', 'Gain (dB)', 0, -60, 30, 'any')],
    limitations: 'Positive gain can clip peaks. Use Peak Normalization to fit a target peak.',
  }),
  audio({
    id: 'audio-fade',
    name: 'Audio Fade',
    description: 'Apply linear fade-in and fade-out envelopes.',
    fields: [time('in', 'Fade in (seconds)', 0.1), time('out', 'Fade out (seconds)', 0.1)],
  }),
  audio({
    id: 'audio-speed',
    name: 'Audio Speed',
    description: 'Change playback speed and pitch together.',
    fields: [numeric('speed', 'Speed multiplier', 1.25, 0.125, 8, 'any')],
    limitations: 'This resamples the waveform. Pitch changes with speed.',
  }),
  audio({
    id: 'audio-normalize',
    name: 'Peak Normalization',
    description: 'Adjust peak level to a target without changing dynamics.',
    fields: [numeric('peak', 'Target peak (dBFS)', -1, -60, 0, 'any')],
  }),
  audio({
    id: 'audio-waveform',
    name: 'Audio Waveform',
    description: 'Visualize the amplitude envelope and download it as PNG.',
    outputFormats: ['PNG'],
    files: { ...audioFile, max: 1 },
  }),
  audio({
    id: 'audio-metadata',
    name: 'Audio Properties',
    description: 'Inspect decoded duration, channels and sample rate.',
    icon: 'info',
    outputFormats: ['Text'],
    files: { ...audioFile, max: 1 },
  }),
  audio({
    id: 'audio-silence',
    name: 'Trim Audio Silence',
    description: 'Remove quiet samples from the start and end.',
    fields: [numeric('threshold', 'Silence threshold (dBFS)', -48, -100, 0, 'any')],
  }),
  audio({
    id: 'audio-channels',
    name: 'Mono / Stereo Converter',
    description: 'Mix channels to mono or duplicate mono as stereo.',
    fields: [
      select('channels', 'Output channels', [
        ['mono', 'Mono'],
        ['stereo', 'Stereo'],
      ]),
    ],
  }),
  video({
    id: 'video-metadata',
    name: 'Video Properties',
    description: 'Read playback duration, dimensions, detected container and declared MIME type.',
    icon: 'info',
    outputFormats: ['Text'],
  }),
  video({
    id: 'video-frame',
    name: 'Extract Video Frame',
    description: 'Download a frame at a specific playback time.',
    fields: [time('seconds', 'Frame time (seconds)')],
  }),
  video({
    id: 'video-thumbnails',
    name: 'Video Thumbnail Sheet',
    description: 'Capture evenly spaced video frames in a contact sheet.',
    fields: [
      numeric('count', 'Thumbnail count', 8, 1),
      numeric('columns', 'Columns', 4, 1),
      numeric('width', 'Thumbnail width (pixels)', 240, 1),
    ],
  }),
]
