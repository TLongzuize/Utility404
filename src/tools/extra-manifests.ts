import type { Category, Tool } from '../engine/types'
import { field, numeric, packTool, select, textInput } from './manifests'

type Details = Pick<Tool, 'id' | 'name' | 'description'> & Partial<Tool>
const tool = (category: Category, icon: string) => (details: Details) =>
  packTool('extras', { category, icon, ...details })
const dev = tool('developer', 'code')
const text = tool('text', 'text')
const design = tool('design', 'design')
const calc = tool('calculators', 'calculator')
const secure = tool('security', 'shield')
const source = (label: string) => ({ ...textInput, label })
const float = (id: string, label: string, initial: string) => field(id, label, initial, 'number', undefined)
const decimal = (id: string, label: string, initial: string) => ({
  ...float(id, label, initial),
  step: 'any',
})
const indent = numeric('indent', 'Indentation', 2, 1, 8)
const encodeDecode = select('mode', 'Operation', [
  ['encode', 'Encode'],
  ['decode', 'Decode'],
])
const styles = [
  ['html-format', 'HTML Formatter', 'HTML', '<main><h1>Utility404</h1></main>', 'html'],
  ['css-format', 'CSS Formatter', 'CSS', 'main{max-width:70ch;margin:auto;}', 'css'],
  ['js-format', 'JavaScript Formatter', 'JavaScript', 'const message={local:true,title:"Utility404"}', 'js'],
  ['sql-format', 'SQL Formatter', 'SQL', 'select id,name from tools where local = true order by name', 'sql'],
] as const

export const extraTools = [
  dev({
    id: 'json-tree',
    name: 'JSON Tree Viewer',
    description: 'Explore nested objects and arrays, with original number tokens preserved.',
    icon: 'braces',
    fields: [source('JSON input')],
    sample: { text: '{"files":["photo.png","report.pdf"],"local":true}' },
    inputFormats: ['JSON'],
    outputFormats: ['JSON tree', 'JSON'],
    outputExtension: 'json',
  }),
  dev({
    id: 'json-to-csv',
    name: 'JSON to CSV',
    description: 'Convert an array of objects into spreadsheet-friendly CSV.',
    fields: [
      source('JSON input'),
      field('spreadsheet', 'Escape formula-like text cells', 'true', 'checkbox'),
    ],
    sample: { text: '[{"name":"PDF","tools":15},{"name":"Image","tools":15}]' },
    inputFormats: ['JSON'],
    outputFormats: ['CSV'],
    outputExtension: 'csv',
    limitations:
      'Preserves JSON numeric text exactly. Missing and null values become empty cells. Import precision-sensitive columns as text in your spreadsheet.',
  }),
  dev({
    id: 'csv-to-json',
    name: 'CSV to JSON',
    description: 'Turn CSV rows into JSON objects using the header row.',
    fields: [
      source('CSV input'),
      select('delimiter', 'CSV delimiter', [
        ['auto', 'Detect from header'],
        ['comma', 'Comma'],
        ['semicolon', 'Semicolon'],
        ['tab', 'Tab'],
      ]),
    ],
    sample: { text: 'name,tools\nPDF,15\nImage,15' },
    inputFormats: ['CSV'],
    outputFormats: ['JSON'],
    outputExtension: 'json',
    limitations: 'Requires a nonempty, unique header row. Cells remain strings.',
  }),
  dev({
    id: 'yaml-convert',
    name: 'YAML Formatter & Converter',
    description: 'Format YAML or convert between YAML and JSON.',
    fields: [
      source('YAML or JSON input'),
      select('mode', 'Operation', [
        ['format', 'Format YAML'],
        ['toJson', 'YAML to JSON'],
        ['toYaml', 'JSON to YAML'],
      ]),
    ],
    sample: { text: 'project: Utility404\nlocal: true' },
    inputFormats: ['YAML', 'JSON'],
    outputFormats: ['YAML', 'JSON'],
    limitations:
      'Converts a single data document. JSON conversion does not preserve YAML comments and anchors.',
  }),
  dev({
    id: 'xml-format',
    name: 'XML Formatter & Validator',
    description: 'Validate XML and optionally format markup with indentation.',
    fields: [
      source('XML input'),
      select('mode', 'Operation', [
        ['validate', 'Validate XML'],
        ['format', 'Format XML'],
      ]),
      indent,
    ],
    sample: { text: '<tools><tool name="Image"/></tools>' },
    inputFormats: ['XML'],
    outputFormats: ['XML', 'Text'],
    limitations:
      'DTD input is rejected. Validation checks well-formed XML syntax. Formatting uses strict whitespace sensitivity.',
  }),
  ...styles.map(([id, name, language, sample, extension]) =>
    dev({
      id,
      name,
      description: `Format ${language} source locally with adjustable indentation.`,
      fields: [
        source(`${language} source`),
        indent,
        ...(id === 'sql-format'
          ? [
              select('dialect', 'Dialect', [
                ['sql', 'Standard SQL'],
                ['postgresql', 'PostgreSQL'],
                ['mysql', 'MySQL'],
                ['sqlite', 'SQLite'],
              ]),
            ]
          : []),
      ],
      sample: { text: sample },
      inputFormats: [language],
      outputFormats: [language],
      outputExtension: extension,
    }),
  ),
  dev({
    id: 'regex-test',
    name: 'Regex Tester',
    description: 'Find JavaScript regex matches and inspect captured groups.',
    icon: 'search',
    fields: [textInput, field('pattern', 'Pattern'), field('flags', 'Flags', 'g')],
    sample: { text: 'PDF page 4, page 25', pattern: 'page (\\d+)', flags: 'g' },
    limitations: 'Patterns use your browser’s JavaScript regex dialect and run in a cancellable worker.',
  }),
  dev({
    id: 'text-diff',
    name: 'Text & Code Diff',
    description: 'Compare two inputs and read a unified line-by-line patch.',
    fields: [field('before', 'Before', '', 'textarea'), field('after', 'After', '', 'textarea')],
    sample: { before: 'const local = false;\n', after: 'const local = true;\n' },
    outputExtension: 'diff',
  }),
  dev({
    id: 'html-entities',
    name: 'HTML Entity Encoder / Decoder',
    description: 'Escape HTML text or decode named and numeric entities.',
    fields: [textInput, encodeDecode],
    sample: { text: '<a title="Utility404">Local & free</a>' },
  }),
  dev({
    id: 'jwt-inspector',
    name: 'JWT Inspector',
    description: 'Decode the header and payload of a compact JWT.',
    icon: 'shield',
    fields: [source('JWT')],
    sensitive: true,
    inputFormats: ['Compact JWT'],
    outputFormats: ['JSON'],
    limitations: 'Decoding is separate from signature verification. Treat these claims as unverified.',
  }),
  dev({
    id: 'number-base',
    name: 'Number Base Converter',
    description: 'Convert exact signed integers between bases 2 through 36.',
    icon: 'binary',
    fields: [
      field('text', 'Integer', '101010'),
      numeric('from', 'Input base', 2, 2, 36),
      numeric('to', 'Output base', 16, 2, 36),
    ],
  }),
  dev({
    id: 'markdown-preview',
    name: 'Markdown Workspace',
    description: 'Edit Markdown and render a safe local preview.',
    fields: [source('Markdown source')],
    sample: { text: '# Utility404\n\n- Local files\n- Open source' },
    inputFormats: ['Markdown'],
    outputFormats: ['Markdown', 'Preview'],
    outputExtension: 'md',
    limitations:
      'The preview removes interactive HTML, external images and links. Export downloads the original Markdown.',
  }),
  text({
    id: 'text-reverse',
    name: 'Text Reversal',
    description: 'Reverse Unicode graphemes while keeping combined characters together.',
    fields: [textInput],
    sample: { text: 'Hello, 👋🏽' },
  }),
  text({
    id: 'text-normalize',
    name: 'Text Normalization',
    description: 'Normalize Unicode to NFC, NFD, NFKC or NFKD.',
    fields: [textInput, select('form', 'Unicode form', ['NFC', 'NFD', 'NFKC', 'NFKD'])],
    sample: { text: 'Cafe\u0301' },
  }),
  text({
    id: 'lorem-ipsum',
    name: 'Lorem Ipsum',
    description: 'Generate complete placeholder paragraphs for layouts.',
    fields: [numeric('count', 'Paragraphs', 3, 1)],
    inputFormats: ['Options'],
  }),
  text({
    id: 'text-hex',
    name: 'UTF-8 Hex Encoder / Decoder',
    description: 'Inspect UTF-8 bytes as hexadecimal or decode them to text.',
    icon: 'binary',
    fields: [textInput, encodeDecode],
    sample: { text: 'Utility404 ✨' },
  }),
  secure({
    id: 'text-hash',
    name: 'Text Hash',
    description: 'Compute a SHA-256 or SHA-512 digest of UTF-8 text.',
    fields: [textInput, select('algorithm', 'Algorithm', ['SHA-256', 'SHA-512'])],
    sensitive: true,
    browser: 'Secure-context Web Crypto in a module worker.',
  }),
  secure({
    id: 'random-bytes',
    name: 'Secure Random Bytes',
    description: 'Generate cryptographic random bytes as hexadecimal or Base64.',
    icon: 'binary',
    fields: [
      numeric('count', 'Bytes', 32, 1),
      select('format', 'Encoding', [
        ['hex', 'Hex'],
        ['base64', 'Base64'],
      ]),
    ],
    sensitive: true,
    inputFormats: ['Options'],
  }),
  design({
    id: 'qr-generator',
    name: 'QR Code Generator',
    description: 'Generate a downloadable QR code for text or a URL.',
    icon: 'grid',
    fields: [
      source('QR content'),
      numeric('scale', 'Pixels per module', 8, 1),
      select('ecc', 'Error correction', ['low', 'medium', 'quartile', 'high'], 'medium'),
    ],
    outputFormats: ['PNG'],
    sample: { text: 'Utility404 — Everything you need.' },
    limitations: 'Payload capacity depends on encoding and the selected error correction level.',
  }),
  design({
    id: 'qr-reader',
    name: 'QR Code Reader',
    description: 'Scan a QR code from a local raster image.',
    icon: 'grid',
    inputFormats: ['JPEG', 'PNG', 'WebP'],
    files: { accept: 'image/jpeg,image/png,image/webp', min: 1, max: 1 },
    limitations:
      'Returns scanned text without opening links. Choose a clear image containing a single visible code.',
  }),
  design({
    id: 'color-converter',
    name: 'Color Converter',
    description: 'Convert opaque HEX, RGB and HSL colors.',
    fields: [field('color', 'HEX, rgb(), or hsl()', '#2946e8')],
    inputFormats: ['HEX', 'RGB', 'HSL'],
    outputFormats: ['HEX', 'RGB', 'HSL'],
  }),
  design({
    id: 'color-palette',
    name: 'Color Palette Generator',
    description: 'Build analogous, complementary or triadic color palettes.',
    fields: [
      field('color', 'Base color', '#2946e8'),
      select('scheme', 'Harmony', ['analogous', 'complementary', 'triadic']),
    ],
    inputFormats: ['HEX', 'RGB', 'HSL'],
    outputFormats: ['HEX'],
  }),
  design({
    id: 'css-gradient',
    name: 'CSS Gradient Generator',
    description: 'Build a two-color linear gradient and copy its CSS.',
    fields: [
      field('from', 'Start color', '#2946e8'),
      field('to', 'End color', '#b9f06c'),
      decimal('angle', 'Angle (degrees)', '135'),
    ],
    outputFormats: ['CSS'],
    outputExtension: 'css',
  }),
  design({
    id: 'css-shadow',
    name: 'CSS Shadow Generator',
    description: 'Compose a box shadow with offsets, blur, spread and transparency.',
    fields: [
      decimal('x', 'Horizontal offset (px)', '0'),
      decimal('y', 'Vertical offset (px)', '8'),
      decimal('blur', 'Blur (px)', '24'),
      decimal('spread', 'Spread (px)', '0'),
      field('color', 'Shadow color', '#151b2c'),
      numeric('opacity', 'Opacity (%)', 20, 0, 100),
      field('inset', 'Inset shadow', '', 'checkbox'),
    ],
    outputFormats: ['CSS'],
    outputExtension: 'css',
  }),
  design({
    id: 'contrast-checker',
    name: 'Contrast Checker',
    description: 'Measure the WCAG contrast ratio of two opaque colors.',
    fields: [
      field('foreground', 'Foreground color', '#151b2c'),
      field('background', 'Background color', '#ffffff'),
    ],
    limitations:
      'Reports WCAG text contrast thresholds for the selected pair. Other accessibility criteria require separate review.',
  }),
  design({
    id: 'aspect-ratio',
    name: 'Aspect Ratio Calculator',
    description: 'Simplify a rectangle’s ratio and find its scaled height.',
    fields: [
      numeric('width', 'Original width', 1920, 1),
      numeric('height', 'Original height', 1080, 1),
      numeric('target', 'Target width', 1280, 1),
    ],
  }),
  design({
    id: 'url-parser',
    name: 'URL Parser',
    description: 'Inspect a URL’s origin, path, fragment and query parameters.',
    icon: 'link',
    fields: [field('url', 'Absolute URL', 'https://example.org/tools?category=pdf#merge')],
    sensitive: true,
  }),
  design({
    id: 'query-editor',
    name: 'Query String Editor',
    description: 'Set, append or delete a query parameter on a URL.',
    icon: 'link',
    fields: [
      field('url', 'Absolute URL', 'https://example.org/tools?category=pdf'),
      field('key', 'Parameter name', 'category'),
      field('value', 'Parameter value', 'image'),
      select('mode', 'Operation', ['set', 'append', 'delete']),
    ],
    sensitive: true,
  }),
  calc({
    id: 'scientific',
    name: 'Scientific Calculator',
    description: 'Calculate arithmetic, powers, roots, logarithms and trigonometry.',
    fields: [
      decimal('a', 'First value', '2'),
      decimal('b', 'Second value', '8'),
      select(
        'operation',
        'Operation',
        [
          ['add', 'Add'],
          ['subtract', 'Subtract'],
          ['multiply', 'Multiply'],
          ['divide', 'Divide'],
          ['power', 'Power'],
          ['sqrt', 'Square root'],
          ['log', 'Natural logarithm'],
          ['sin', 'Sine (degrees)'],
          ['cos', 'Cosine (degrees)'],
          ['tan', 'Tangent (degrees)'],
        ],
        'power',
      ),
    ],
  }),
  calc({
    id: 'percentage',
    name: 'Percentage Calculator',
    description: 'Calculate a percentage, a share of a total or percentage change.',
    fields: [
      decimal('a', 'First value', '15'),
      decimal('b', 'Second value', '200'),
      select('operation', 'Operation', [
        ['of', 'A percent of B'],
        ['share', 'A as a percentage of B'],
        ['change', 'Change from A to B'],
      ]),
    ],
  }),
  calc({
    id: 'unit-converter',
    name: 'Unit Converter',
    description: 'Convert length, mass and time between standard units.',
    fields: [
      decimal('value', 'Value', '1'),
      select(
        'from',
        'From',
        ['mm', 'cm', 'm', 'km', 'in', 'ft', 'mi', 'g', 'kg', 'oz', 'lb', 's', 'min', 'h', 'day'],
        'm',
      ),
      select(
        'to',
        'To',
        ['mm', 'cm', 'm', 'km', 'in', 'ft', 'mi', 'g', 'kg', 'oz', 'lb', 's', 'min', 'h', 'day'],
        'cm',
      ),
    ],
  }),
  calc({
    id: 'data-storage',
    name: 'Data Storage Converter',
    description: 'Convert between bits, bytes and decimal or binary units.',
    fields: [
      decimal('value', 'Value', '1'),
      select('from', 'From', ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB'], 'GiB'),
      select('to', 'To', ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB'], 'MB'),
    ],
  }),
  calc({
    id: 'temperature',
    name: 'Temperature Converter',
    description: 'Convert Celsius, Fahrenheit and Kelvin.',
    fields: [
      decimal('value', 'Value', '20'),
      select('from', 'From', ['°C', '°F', 'K']),
      select('to', 'To', ['°C', '°F', 'K'], '°F'),
    ],
  }),
  calc({
    id: 'time-zone',
    name: 'Time Zone Converter',
    description: 'Display an ISO timestamp in an IANA time zone.',
    icon: 'clock',
    fields: [
      field('date', 'ISO timestamp', '2026-01-01T12:00:00Z'),
      field('zone', 'IANA time zone', 'Asia/Ho_Chi_Minh'),
    ],
    limitations: 'Requires an input offset or UTC marker and uses the browser’s time-zone database.',
  }),
  calc({
    id: 'date-difference',
    name: 'Date Difference',
    description: 'Count signed calendar days and weeks between two dates.',
    icon: 'clock',
    fields: [
      field('start', 'Start date (YYYY-MM-DD)', '2024-01-01'),
      field('end', 'End date (YYYY-MM-DD)', '2024-02-01'),
    ],
  }),
  calc({
    id: 'age-calculator',
    name: 'Age Calculator',
    description: 'Calculate calendar age in years, months and days.',
    icon: 'clock',
    fields: [
      field('start', 'Birth date (YYYY-MM-DD)', '2000-01-01'),
      field('end', 'As-of date (YYYY-MM-DD)', '', 'text', 'Leave blank to use today’s device date.'),
    ],
    limitations: 'For shorter months, anniversaries use the last day of that month.',
  }),
  calc({
    id: 'ratio-calculator',
    name: 'Ratio Simplifier',
    description: 'Find the lowest terms of a ratio of two whole numbers.',
    fields: [field('a', 'First whole number', '1280'), field('b', 'Second whole number', '720')],
  }),
  calc({
    id: 'average',
    name: 'Average Calculator',
    description: 'Calculate mean, median, minimum and maximum for a list of numbers.',
    fields: [source('Numbers')],
    sample: { text: '4, 7, 9, 10, 12' },
  }),
]
