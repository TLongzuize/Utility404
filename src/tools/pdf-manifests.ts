import type { Tool } from '../engine/types'
import { field, numeric, packTool, select } from './manifests'

const one = { accept: 'application/pdf,.pdf', min: 1, max: 1 }
const pages = field(
  'pages',
  'Pages',
  '',
  'text',
  'Use comma-separated numbers and ranges, such as 1, 3-5. Leave blank for all pages.',
)
const requiredPages = { ...pages, help: 'Use comma-separated numbers and ranges, such as 1, 3-5.' }
const size = numeric('size', 'Font size (points)', 16, 1, 500, 'any')
const copy = field(
  'portableCopy',
  'Allow HTTP(S) links and discard bookmarks and accessibility tags',
  '',
  'checkbox',
  'Forms, attachments and unsupported annotations still block assembly. Keep the original for accessibility.',
)
const portable =
  'Page assembly supports PDFs without forms, annotations, bookmarks, tagged structure or attachments. The source remains unchanged.'
const watermark =
  'Supports Latin text, including Vietnamese. Some characters, including emoji, are unavailable. Digitally signed files are rejected.'
const infoMetadata =
  'Edits the PDF Info dictionary. Embedded XMP metadata is preserved, so a viewer that prefers XMP can still display the original values.'

const pdf = (details: Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>) =>
  packTool('pdf', {
    category: 'pdf',
    workflowFiles: 'one',
    icon: 'pdf',
    inputFormats: ['PDF'],
    outputFormats: ['PDF'],
    files: one,
    validation: 'Checks the PDF signature and rejects unreadable or encrypted PDFs.',
    limitations:
      'PDFs are held in memory. Changes are saved in a new file. Digitally signed PDFs are rejected by editing tools.',
    ...details,
  })
const render = {
  browser: 'Module workers, OffscreenCanvas and current PDF.js browser APIs.',
  validation: 'Validates PDF data and requested pages. Encrypted files are unsupported.',
}

export const pdfTools = [
  pdf({
    id: 'merge-pdf',
    name: 'Merge PDF',
    description: 'Combine PDF documents in the order you choose.',
    files: { ...one, min: 2, max: undefined },
    fields: [copy],
    keywords: ['combine', 'join'],
    notice: portable,
    limitations: portable,
  }),
  pdf({
    id: 'split-pdf',
    workflowFiles: 'per-page',
    name: 'Split PDF',
    description: 'Save each page as its own PDF file.',
    fields: [copy, pages],
    limitations: portable,
  }),
  pdf({
    id: 'extract-pdf-pages',
    name: 'Extract PDF Pages',
    description: 'Copy a selection of pages into a new PDF.',
    fields: [copy, requiredPages],
    notice: portable,
    limitations: portable,
  }),
  pdf({
    id: 'remove-pdf-pages',
    name: 'Remove PDF Pages',
    description: 'Delete selected pages from a new copy of a PDF.',
    fields: [copy, requiredPages],
    limitations: portable,
  }),
  pdf({
    id: 'reorder-pdf-pages',
    name: 'Reorder PDF Pages',
    description: 'Arrange every page in a new order.',
    fields: [
      copy,
      field('pages', 'New page order', '', 'text', 'Enter every page exactly once, such as 3, 1, 2.'),
    ],
    notice: portable,
    limitations: portable,
  }),
  pdf({
    id: 'rotate-pdf',
    name: 'Rotate PDF Pages',
    description: 'Rotate selected pages in right-angle increments.',
    fields: [
      pages,
      select('rotation', 'Rotation', [
        ['90', '90° clockwise'],
        ['180', '180°'],
        ['270', '90° counterclockwise'],
      ]),
    ],
  }),
  pdf({
    id: 'preview-pdf',
    name: 'PDF Page Preview',
    description: 'Render a selected page as a previewable PNG.',
    fields: [numeric('page', 'Page number', 1, 1)],
    outputFormats: ['PNG'],
    ...render,
  }),
  pdf({
    id: 'pdf-to-image',
    workflowFiles: 'per-page',
    name: 'PDF to Image',
    description: 'Export selected pages as separate PNG files.',
    fields: [
      pages,
      select('dpi', 'Resolution', [
        ['96', '96 dpi'],
        ['144', '144 dpi'],
        ['216', '216 dpi'],
        ['288', '288 dpi'],
      ]),
    ],
    outputFormats: ['PNG'],
    ...render,
    limitations:
      'Renders visible pixels. Exported images contain no searchable text or active links. Complex fonts, color profiles and newer codecs can vary by browser.',
  }),
  pdf({
    id: 'image-to-pdf',
    name: 'Image to PDF',
    description: 'Place each JPEG, PNG or WebP image on a PDF page.',
    icon: 'image',
    inputFormats: ['JPEG', 'PNG', 'WebP'],
    files: { accept: 'image/jpeg,image/png,image/webp', min: 1 },
    fields: [
      select('paper', 'Page size', [
        ['a4', 'A4'],
        ['letter', 'US Letter'],
        ['image', 'Match image'],
      ]),
      numeric('margin', 'Margin (points)', 18, 0, 200, 'any'),
    ],
    validation: 'Checks the image signature, rejects animated inputs, and validates the decoded dimensions.',
  }),
  pdf({
    id: 'pdf-to-text',
    name: 'PDF to Text',
    description: 'Extract the searchable text layer from PDF pages.',
    icon: 'text',
    fields: [pages],
    outputFormats: ['Text'],
    ...render,
    limitations:
      'Text order follows the document. Scanned pages require OCR, which this tool does not perform.',
  }),
  pdf({
    id: 'pdf-page-numbers',
    name: 'Add PDF Page Numbers',
    description: 'Place sequential page numbers at the bottom of each page.',
    fields: [numeric('start', 'Start numbering at', 1), { ...size, initial: '12' }],
    limitations:
      'Numbering follows page order and preserves the existing PDF objects. Digitally signed PDFs are rejected.',
  }),
  pdf({
    id: 'pdf-watermark',
    name: 'Add PDF Watermark',
    description: 'Overlay a translucent text watermark on selected pages.',
    fields: [
      pages,
      field('watermark', 'Watermark text', '', 'text', 'Supports Vietnamese and other Latin text.'),
      size,
      numeric('opacity', 'Opacity (%)', 32, 1, 100),
    ],
    limitations: watermark,
  }),
  pdf({
    id: 'pdf-metadata',
    name: 'PDF Metadata Viewer',
    description: 'Read page count, title, author, creator and dates.',
    icon: 'info',
    outputFormats: ['Text'],
  }),
  pdf({
    id: 'pdf-edit-metadata',
    name: 'PDF Metadata Editor',
    description: 'Change the document information dictionary in a new copy.',
    fields: [
      field('title', 'Title'),
      field('author', 'Author'),
      field('subject', 'Subject'),
      field('keywords', 'Keywords (comma-separated)'),
      field('clearBlank', 'Clear fields left blank', '', 'checkbox'),
    ],
    notice: infoMetadata,
    limitations: infoMetadata,
  }),
  pdf({
    id: 'pdf-fill-form',
    name: 'Fill PDF Form',
    description: 'Inspect supported form fields and fill them from JSON.',
    fields: [
      field(
        'data',
        'Field values (JSON)',
        '{}',
        'textarea',
        'Use field names as keys. Supply strings for text or choices and true or false for checkboxes. Run with {} to list available fields.',
      ),
    ],
    limitations:
      'Supports AcroForm text, checkboxes, radio buttons and dropdowns. XFA, signatures, unsupported characters and invalid choices are rejected.',
  }),
]
