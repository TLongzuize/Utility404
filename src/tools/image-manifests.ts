import type { Tool } from '../engine/types'
import { field, numeric, packTool, select, textInput } from './manifests'

const formats = ['JPEG', 'PNG', 'WebP']
const accept = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
const batch = { accept, min: 1, batch: true }
const one = { accept, min: 1, max: 1 }
const format = select('format', 'Output format', [
  ['png', 'PNG'],
  ['jpeg', 'JPEG'],
  ['webp', 'WebP'],
])
const quality = {
  ...numeric('quality', 'JPEG / WebP quality (%)', 82, 1, 100),
  hiddenWhen: { field: 'format', value: 'png' },
}
const width = numeric('width', 'Width (pixels)', 800, 1)
const height = numeric('height', 'Height (pixels)', 600, 1)
const banner = { ...textInput, label: 'Base64 image data', placeholder: 'Paste Base64 or an image data URL…' }

const image = (details: Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>) =>
  packTool('image', {
    category: 'image',
    workflowFiles: 'per-input',
    icon: 'image',
    inputFormats: formats,
    outputFormats: formats,
    files: batch,
    browser: 'Module workers with image decoding and OffscreenCanvas. WebP encoding varies by browser.',
    validation: 'Checks file signatures, animation and decoded dimensions before processing.',
    limitations:
      'Static raster images only. Re-encoded outputs have new pixel data and drop original EXIF, ICC and other source metadata. JPEG uses a white background for transparency.',
    ...details,
  })

export const imageTools = [
  image({
    id: 'image-convert',
    name: 'Image Converter',
    description: 'Convert one or many images to PNG, JPEG or WebP.',
    keywords: ['batch convert', 'jpg'],
    fields: [format, quality],
  }),
  image({
    id: 'image-compress',
    name: 'Image Compressor',
    description: 'Reduce image size with adjustable JPEG or WebP quality.',
    keywords: ['optimize', 'shrink'],
    fields: [
      select('format', 'Output format', [
        ['jpeg', 'JPEG'],
        ['webp', 'WebP'],
      ]),
      numeric('quality', 'Output quality (%)', 76, 1, 100),
    ],
    outputFormats: ['JPEG', 'WebP'],
  }),
  image({
    id: 'image-resize',
    name: 'Image Resizer',
    description: 'Resize images to an exact size or fit within a box.',
    fields: [
      width,
      height,
      select('fit', 'Sizing', [
        ['contain', 'Keep aspect ratio'],
        ['stretch', 'Exact width and height'],
      ]),
      format,
      quality,
    ],
  }),
  image({
    id: 'image-crop',
    name: 'Image Cropper',
    description: 'Crop an image using pixel coordinates.',
    files: one,
    fields: [
      numeric('x', 'Left (pixels)', 0),
      numeric('y', 'Top (pixels)', 0),
      { ...width, initial: '256' },
      { ...height, initial: '256' },
      format,
      quality,
    ],
  }),
  image({
    id: 'image-rotate',
    name: 'Rotate & Flip Image',
    description: 'Rotate by right angles or flip any number of images.',
    fields: [
      select('rotation', 'Rotation', [
        ['0', 'None'],
        ['90', '90° clockwise'],
        ['180', '180°'],
        ['270', '90° counterclockwise'],
      ]),
      select('flip', 'Flip before rotation', [
        ['none', 'None'],
        ['x', 'Horizontal'],
        ['y', 'Vertical'],
      ]),
      format,
      quality,
    ],
  }),
  image({
    id: 'image-metadata',
    name: 'Image Metadata Viewer',
    description: 'Inspect dimensions, EXIF and other embedded tags.',
    icon: 'info',
    files: one,
    outputFormats: ['Text'],
    limitations:
      'The viewer decodes common embedded EXIF, XMP, IPTC and ICC tags. Some proprietary tags may be absent.',
  }),
  image({
    id: 'image-strip',
    name: 'Remove Image Metadata',
    description: 'Export fresh PNG files without the original embedded metadata.',
    icon: 'shield',
    outputFormats: ['PNG'],
  }),
  image({
    id: 'image-watermark',
    name: 'Image Watermark',
    description: 'Stamp your own text on a corner or the center.',
    fields: [
      field('watermark', 'Watermark text'),
      select('position', 'Position', [
        ['bottom', 'Bottom right'],
        ['top', 'Top left'],
        ['center', 'Center'],
      ]),
      numeric('opacity', 'Opacity (%)', 80, 1, 100),
      format,
      quality,
    ],
  }),
  image({
    id: 'image-filter',
    name: 'Image Filters',
    description: 'Adjust brightness and contrast, or apply grayscale or inversion.',
    fields: [
      select('filter', 'Effect', [
        ['none', 'None'],
        ['gray', 'Grayscale'],
        ['invert', 'Invert'],
      ]),
      numeric('brightness', 'Brightness (%)', 100, 0, 200),
      numeric('contrast', 'Contrast (%)', 100, 0, 200),
      format,
      quality,
    ],
  }),
  image({
    id: 'image-colors',
    name: 'Color Extractor',
    description: 'Find dominant colors and export their hex values.',
    icon: 'design',
    files: one,
    fields: [numeric('count', 'Colors', 6, 1, 24)],
    outputFormats: ['Text'],
    limitations: 'Samples up to 180 pixels per side and groups nearby colors.',
  }),
  image({
    id: 'image-compare',
    name: 'Image Comparison',
    description: 'Measure pixel changes and export a visible difference map.',
    files: { accept, min: 2, max: 2 },
    outputFormats: ['PNG', 'Text'],
    limitations: 'Both decoded images must have equal dimensions.',
  }),
  image({
    id: 'image-collage',
    name: 'Image Collage',
    description: 'Arrange your images on a customizable grid.',
    files: { accept, min: 2 },
    fields: [
      numeric('columns', 'Columns', 2, 1),
      numeric('cell', 'Tile size (pixels)', 320, 1),
      numeric('gap', 'Gap (pixels)', 12),
      field('background', 'Background hex', '#ffffff'),
      format,
      quality,
    ],
  }),
  image({
    id: 'image-base64',
    name: 'Image to Base64',
    description: 'Encode a raster image as a Base64 data URL.',
    icon: 'binary',
    files: one,
    outputFormats: ['Data URL'],
    limitations: 'The output contains the exact source bytes, including any embedded metadata.',
  }),
  image({
    id: 'base64-image',
    name: 'Base64 to Image',
    description: 'Decode and download an image from Base64 or a data URL.',
    icon: 'binary',
    files: undefined,
    inputFormats: ['Base64', 'Data URL'],
    fields: [banner],
    limitations: 'Supports valid static JPEG, PNG and WebP data.',
  }),
  image({
    id: 'favicon',
    name: 'Favicon Generator',
    description: 'Create a multi-size ICO and a 180 px PNG from your image.',
    files: one,
    outputFormats: ['ICO', 'PNG'],
    limitations:
      'ICO includes transparent 16, 32 and 48 pixel icons. The image is fitted to each square canvas.',
  }),
]
