export const presetDetails = [
  {
    input: 'One or more JPEG, PNG or WebP images',
    output: 'One JPEG per image, with metadata removed',
    example: 'image',
  },
  {
    input: 'One or more JPEG, PNG or WebP images',
    output: 'One PDF with one page per image',
    example: 'image',
  },
  { input: 'One PDF without interactive or structured content', output: 'One PNG per PDF page' },
  { input: 'One or more browser-decodable recordings', output: 'One normalized PCM WAV per recording' },
  {
    input: 'One or more files, including empty files',
    output: 'One ZIP with renamed entries in input order',
    example: 'archive',
  },
  {
    input: 'A JSON array of objects with scalar cells',
    output: 'One CSV, preserving numeric spelling',
    example: 'text',
  },
  { input: 'One or more JPEG, PNG or WebP images', output: 'Word counts from recognized text' },
] as const

export async function workflowExample(kind: 'image' | 'archive' | 'text') {
  if (kind === 'text')
    return { text: '[{"city":"Đà Nẵng","value":1e-400},{"city":"Hà Nội","value":2}]', files: [] as File[] }
  if (kind === 'archive')
    return {
      files: [
        new File(['Utility404 sample'], 'sample.txt', { type: 'text/plain' }),
        new File([], 'empty.txt', { type: 'text/plain' }),
      ],
      text: '',
    }
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 64
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser could not create the sample image.')
  context.fillStyle = '#1432a0'
  context.fillRect(0, 0, 96, 64)
  context.fillStyle = '#ffe8a1'
  context.fillRect(12, 12, 72, 40)
  try {
    const blob = await new Promise<Blob>((accept, reject) =>
      canvas.toBlob(
        (data) =>
          data ? accept(data) : reject(new Error('This browser could not create the sample image.')),
        'image/png',
      ),
    )
    return { files: [new File([blob], 'utility404-sample.png', { type: 'image/png' })], text: '' }
  } finally {
    canvas.width = canvas.height = 0
  }
}
