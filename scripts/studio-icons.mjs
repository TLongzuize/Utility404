// Original Utility404 pixel glyphs. Run with Node to regenerate the static sprite.
// Most tool marks occupy a 14 × 12 window inside a 24 × 24 family silhouette.
// Flatten the drawings for browsers that cannot resolve nested external <use>.
import { readFile, writeFile, readdir } from 'node:fs/promises'

const source = await readFile(new URL('studio-categories.svg', import.meta.url), 'utf8')
const symbols = [source.slice(source.indexOf('  <symbol'), source.indexOf('</svg>')).trimEnd()]
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}z`
const path = (color, d) => `<path fill="${color}" fill-rule="evenodd" d="${d}"/>`
const symbol = (id, art) => symbols.push(`  <symbol id="${id}" viewBox="0 0 24 24">${art}</symbol>`)
const white = '#fff',
  ink = '#21344a',
  gold = '#ffcc42',
  red = '#ff5660',
  green = '#35bd83',
  blue = '#358ee9'

// Category silhouettes, with contrasting surfaces for the pictograms.
const frames = {
  pdf: [
    '#b12038',
    path('#682431', 'M5 0h11v2h2v2h2v2h2v16h-2v2H4v-2H2V2h3z') +
      path('#fff5e9', 'M4 2h10v5h6v15H4z') +
      path('#f35051', 'M16 3h1v2h2v1h-3zM4 2h8v3H4zM4 21h16v1H4z'),
  ],
  image: [
    '#0c523e',
    path('#103e38', 'M2 1h20v2h2v18h-2v2H2v-2H0V3h2z') +
      path('#b6efff', rect(2, 3, 20, 18)) +
      path('#58b661', 'M2 17h3v2h12v-2h2v-2h3v6H2z') +
      path('#128267', 'M12 21v-2h6v-2h2v-2h2v6z') +
      path('#ffa82d', rect(3, 3, 3, 3)),
  ],
  audio: [
    '#773509',
    path('#642e0e', 'M5 1h14v2h2v3h2v14h-2v2H3v-2H1V6h2V3h2z') +
      path('#ffa34b', rect(3, 6, 18, 14) + rect(5, 4, 14, 2)) +
      path('#ffe5a3', rect(5, 6, 14, 12)) +
      path('#e75822', rect(3, 10, 2, 7) + rect(19, 10, 2, 7)),
  ],
  video: [
    '#6e194d',
    path('#591738', rect(0, 2, 24, 20)) +
      path('#ffa7d3', rect(2, 6, 20, 12)) +
      path(
        '#fc6697',
        Array.from({ length: 5 }, (_, i) => rect(1 + 5 * i, 3, 2, 2) + rect(1 + 5 * i, 19, 2, 2)).join(''),
      ),
  ],
  files: [
    '#6c3e14',
    path('#623916', 'M1 2h9v2h12v2h2v15h-2v2H2v-2H0V3h1z') +
      path('#ed9e26', 'M2 4h7v2h13v15H2z') +
      path('#ffdc60', rect(2, 8, 20, 11)) +
      path('#fff6b9', rect(2, 6, 20, 2)),
  ],
  developer: [
    white,
    path('#39295a', 'M2 1h20v2h2v18h-2v2H2v-2H0V3h2z') +
      path('#7951ce', rect(2, 3, 20, 18)) +
      path('#d5baff', rect(2, 3, 20, 3)) +
      path('#39295a', rect(3, 4, 2, 1) + rect(7, 4, 2, 1) + rect(11, 4, 2, 1)),
  ],
  text: [
    white,
    path('#183869', 'M3 0h18v2h2v20h-2v2H3v-2H1V2h2z') +
      path('#276ac4', rect(3, 2, 18, 20)) +
      path('#86cbff', 'M3 2h18v2H5v14H3z') +
      path('#174fa1', 'M19 4h2v18H3v-2h16z'),
  ],
  security: [
    '#0c484d',
    path('#173e49', 'M7 0h10v2h3v4h3v15h-2v2H3v-2H1V6h3V2h3zM8 3h8v3H8z') +
      path('#1fb799', rect(3, 8, 18, 13)) +
      path('#7aefd0', rect(3, 8, 18, 11)) +
      path('#b4e4ed', 'M6 2h1V1h10v1H7v4H6z'),
  ],
  design: [
    '#712465',
    path('#5d234f', 'M4 1h16v2h3v18h-2v2H3v-2H1V3h3z') +
      path('#ffe7f5', rect(3, 3, 18, 18)) +
      path('#fc70a3', rect(3, 3, 18, 2) + rect(3, 19, 6, 2)) +
      path(gold, rect(9, 19, 6, 2)) +
      path('#4cc6c8', rect(15, 19, 6, 2)),
  ],
  calculators: [
    '#14446e',
    path('#152f58', 'M4 0h16v2h2v20h-2v2H4v-2H2V2h2z') +
      path('#449dc5', rect(4, 2, 16, 20)) +
      path('#d4fbff', rect(4, 3, 16, 12)) +
      path(white, rect(5, 17, 3, 3) + rect(10, 17, 3, 3)) +
      path('#ffb832', rect(15, 17, 4, 3)),
  ],
}

// The small lettering is drawn from scratch. No fonts or embedded text resources.
const font = {
  0: '75557',
  1: '26227',
  2: '71747',
  3: '71717',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71122',
  8: '75757',
  9: '75717',
  A: '25755',
  B: '65656',
  C: '74447',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11157',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '57775',
  O: '75557',
  P: '75744',
  Q: '75573',
  R: '75655',
  S: '74717',
  T: '72222',
  U: '55557',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
  a: '03175',
  i: '20222',
  '+': '02720',
  '-': '00700',
  '.': '00002',
  '=': '07070',
  '/': '11244',
  ':': '02020',
  '?': '61202',
  '<': '12421',
  '>': '42124',
  '{': '32423',
  '}': '62126',
  '&': '64653',
  '*': '05250',
}
function lettering(str, x, y, scale = 1) {
  let d = ''
  for (const c of str) {
    const glyph = font[c]
    if (!glyph) throw Error(c)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 3; k++)
        if (Number(glyph[j]) & (4 >> k)) d += rect(x + k * scale, y + j * scale, scale, scale)
    x += 4 * scale
  }
  return d
}
const label = (str) => {
  const scale = str.length <= 2 ? 2 : 1
  return lettering(str, Math.floor((14 - (str.length * 4 - 1) * scale) / 2), scale === 1 ? 4 : 1, scale)
}
const ring = (x, y, w, h, b = 2) => rect(x, y, w, h) + rect(x + b, y + b, w - b * 2, h - b * 2)
const dot = rect(6, 1, 3, 2) + 'M4 4h5v6h2v2H4v-2h2V6H4z'
const check = 'M0 5h2v2h2v2h2V7h2V5h2V3h2V1h2v4h-2v2h-2v2H8v2H6v1H4v-1H2V9H0z'
const up = 'M6 0h2v2h2v2h2v2h2v2h-4V6H8v6H6V6H4v2H0V6h2V4h2V2h2z'
const swap = 'M0 2h9V0h2v2h2v2h-2v2H9V4H0zM14 8H5V6H3v2H1v2h2v2h2v-2h9z'
const inward = 'M0 4h4V0h2v6H0zM14 8h-4v4H8V6h6z'
const outward = 'M0 0h6v2H2v4H0zM14 12H8v-2h4V6h2z'
const stack = 'M0 0h10v2H2v6H0z' + ring(4, 4, 10, 8)
const photo = ring(0, 0, 14, 12) + 'M3 8h1V6h2v2h1V6h2V4h2v5H3z' + rect(3, 3, 2, 2)
const find = ring(1, 0, 9, 9) + 'M10 8h2v2h2v2h-4z'
const rotate = 'M0 0h2v2h2V1h7v2h2v6h-2v2H4V9h7V3H5v1h1v2H0z'
const split = 'M1 1h5v2H3v3h3v5H4V8H1zM8 1h5v7h-3v3H8V6h3V3H8z'
const join = 'M0 0h3v3h2v2h4V3h2V0h3v4h-2v2h-2v2H8v4H6V8H4V6H2V4H0z'
const pen = 'M0 12V8h2V6h2V4h2V2h2v2h2v2H8v2H6v2H4v2zM10 0h3v1h1v2h-2v1h-1V2h-1z'
const hash = 'M3 0h2v3h4V0h2v3h3v2h-3v2h3v2h-3v3H9V9H5v3H3V9H0V7h3V5H0V3h3zM5 5h4v2H5z'
const drop = 'M6 0h2v2h2v2h1v2h1v4h-2v2H4v-2H2V6h1V4h1V2h2zM4 7h2v2H4z'
const clock = ring(1, 0, 12, 12) + 'M6 2h2v4h2v2H6z'
const wave = rect(0, 5, 2, 3) + rect(3, 2, 2, 8) + rect(6, 0, 2, 12) + rect(9, 3, 2, 6) + rect(12, 5, 2, 2)
const zip = 'M1 0h12v2H1zM1 4h12v2H1zM1 8h12v2H1z'
const marker = 'M2 0h10v2H2zM0 2h2v8H0zM2 10h10v2H2zM12 2h2v8h-2z'
const key = ring(0, 1, 8, 8) + 'M8 4h6v5h-2V7h-2v1H9V7H8z'
const bars = (values) => values.map((v, i) => rect(i * 3, 12 - v, 2, v)).join('')
const compare = ring(0, 2, 5, 8, 1) + rect(6, 0, 2, 12) + rect(9, 2, 5, 8)
const columns = rect(1, 0, 2, 12) + rect(5, 0, 2, 12) + rect(9, 0, 3, 8) + rect(9, 10, 3, 2)
const diff = lettering('+', 0, 0, 2) + rect(8, 5, 6, 2)
const normal = rect(0, 0, 14, 2) + rect(0, 10, 14, 2) + rect(2, 4, 10, 4)
const spark = 'M4 0h2v3h2v1h2v2H8v1H6v3H4V7H2V6H0V4h2V3h2z' + rect(10, 8, 3, 3) + rect(11, 0, 2, 2)
const qr =
  ring(0, 0, 5, 5, 1) +
  ring(8, 0, 5, 5, 1) +
  ring(0, 7, 5, 5, 1) +
  rect(7, 7, 3, 3) +
  rect(11, 10, 3, 2) +
  rect(11, 6, 2, 2) +
  rect(2, 2, 1, 1) +
  rect(10, 2, 1, 1) +
  rect(2, 9, 1, 1)
const encode = lettering('64', 3, 0) + 'M0 8h9V6h2v2h2v2h-2v2H9v-2H0z'
const decode = lettering('64', 3, 0) + 'M14 8H5V6H3v2H1v2h2v2h2v-2h9z'
const swatches = [path(red, rect(0, 1, 6, 6)), path(gold, rect(4, 3, 6, 6)), path(blue, rect(8, 5, 6, 6))]
// Keep the landscape, document, film and zipper details of the Studio shortcuts.
const art = (id) =>
  source
    .split('id="' + id + '" viewBox="0 0 24 24">')[1]
    .split('</symbol>')[0]
    .trim()
const tile = (id, x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})">${art(id)}</g>`
const shortcuts = {
  'merge-pdf': path('#6e2732', 'M2 0h12v2H4v15H0V2h2z') + tile('pdf', 2, 2, 0.91),
  'image-compress':
    tile('image', 0, 1, 0.95) +
    path(ink, 'M12 0h3v9h-9V6h6zM22 18h-5v6h-3v-9h8z') +
    path(white, 'M13 0h1v8H6V7h7zM22 16h-7v8h1v-7h6z'),
  'zip-create': art('files') + path('#633b16', 'M4 12h2v2h2v-2h2v6H4z') + path(white, rect(6, 14, 2, 2)),
  'qr-generator': art('design'),
  'password-generator':
    path('#173e49', 'M8 1h8v2h2v2h1v5h3v11h-2v2H4v-2H2V10h3V5h1V3h2zm1 4v5h6V5z') +
    path('#b4e4ed', 'M7 5h1V3h8v2H8v5H7z') +
    path('#48d2c0', 'M4 12h16v9H4z') +
    path('#a5f8df', 'M4 12h16v1H6v6H4z') +
    path('#11948f', 'M18 13h2v8H4v-2h14z') +
    path('#173e49', ring(6, 14, 6, 6) + 'M12 16h6v4h-2v-2h-4z'),
  'video-frame':
    art('video') +
    path('#ffd2df', rect(7, 7, 10, 10)) +
    path('#95285d', 'M7 16v-4h2v-2h2v2h2v2h1v-2h2v2h1v3H7z') +
    path('#e8518a', rect(13, 8, 3, 3)),
}
const groups = {
  pdf: {
    'split-pdf': split,
    'extract-pdf-pages': up,
    'remove-pdf-pages': rect(1, 5, 12, 3),
    'reorder-pdf-pages': swap,
    'rotate-pdf': rotate,
    'preview-pdf': find,
    'pdf-to-image': photo,
    'image-to-pdf': label('PDF') + rect(2, 1, 9, 1) + rect(2, 10, 9, 1),
    'pdf-to-text': label('T'),
    'pdf-page-numbers': hash,
    'pdf-watermark': drop,
    'pdf-metadata': dot,
    'pdf-edit-metadata': pen,
    'pdf-fill-form': check + rect(0, 0, 7, 2),
  },
  image: {
    'image-convert': swap,
    'image-resize': outward + rect(5, 5, 4, 2),
    'image-crop': 'M2 0h2v2h8v6h2v2h-2v2h-2v-2H2V4H0V2h2zM4 4h6v4H4z',
    'image-rotate': rotate,
    'image-metadata': dot,
    'image-strip': [path(ink, dot), path(red, 'M0 10h2V8h2V6h2V4h2V2h2V0h4v2h-2v2h-2v2H8v2H6v2H4v2H0z')],
    'image-watermark': drop,
    'image-filter': spark,
    'image-colors': swatches,
    'image-compare': compare,
    'image-collage': rect(0, 0, 6, 12) + rect(8, 0, 6, 5) + rect(8, 7, 6, 5),
    'image-base64': encode,
    'base64-image': decode,
    favicon: 'M2 12V0h10v2h2v5H6v5zM6 2h4v3H6z',
  },
  audio: {
    'audio-convert': swap,
    'audio-cut':
      ring(0, 0, 5, 5, 1) + ring(0, 7, 5, 5, 1) + 'M5 3h2v1h2V2h2V0h3v2h-2v2h-2v4h2v2h2v2h-3v-2H9V8H7v1H5z',
    'audio-merge': join,
    'audio-compress': inward,
    'audio-volume': 'M0 4h3V2h2V0h2v12H5v-2H3V8H0z' + rect(9, 4, 2, 4) + rect(12, 2, 2, 8),
    'audio-fade': bars([2, 4, 6, 8, 11]),
    'audio-speed': 'M0 0h2v2h2v2h2v4H4v2H2v2H0zM8 0h2v2h2v2h2v4h-2v2h-2v2H8z',
    'audio-normalize': normal,
    'audio-waveform': wave,
    'audio-metadata': dot,
    'audio-silence': rect(0, 0, 2, 12) + rect(12, 0, 2, 12) + rect(4, 5, 6, 2),
    'audio-channels': label('LR'),
  },
  video: {
    'video-metadata': dot,
    'video-thumbnails': ring(0, 0, 6, 5, 1) + ring(8, 0, 6, 5, 1) + ring(0, 7, 6, 5, 1) + ring(8, 7, 6, 5, 1),
  },
  files: {
    'zip-view': find,
    'zip-extract': up,
    'file-compare': compare,
    'file-rename': pen,
    'file-sizes': bars([11, 5, 8, 3, 7]),
    'file-duplicates': stack,
    'file-signature': columns,
    'file-metadata': dot,
    'file-base64': encode,
    'base64-file': decode,
    'file-split': split,
    'file-join': join,
  },
  developer: {
    'json-formatter': label('{}'),
    'json-validator': check,
    'json-minifier': inward,
    base64: label('64'),
    'url-encoder': ring(0, 3, 6, 6) + ring(8, 3, 6, 6) + rect(3, 5, 8, 2),
    'unix-timestamp': clock,
    'uuid-generator': label('ID'),
    'json-tree': 'M0 0h5v4H3v5h5V7h5v5H8v-1H1V4H0z' + rect(8, 0, 5, 5) + rect(5, 1, 3, 2),
    'json-to-csv': label('CSV') + rect(1, 1, 11, 1) + rect(1, 10, 11, 1),
    'csv-to-json': lettering('{}', 6, 3) + 'M0 4h2V2h1v2h2v3H3v2H2V7H0z',
    'yaml-convert': label('Y') + rect(0, 0, 2, 2) + rect(12, 0, 2, 2),
    'xml-format': label('<X>'),
    'html-format': label('<>'),
    'css-format': hash,
    'js-format': label('JS'),
    'sql-format': label('SQL') + rect(1, 0, 11, 2) + rect(1, 10, 11, 2),
    'regex-test': label('.*'),
    'text-diff': diff,
    'html-entities': label('&') + rect(12, 4, 2, 2) + rect(12, 8, 2, 3),
    'jwt-inspector': [
      path('#54ffeb', rect(0, 2, 3, 8)),
      path(white, rect(5, 2, 4, 8)),
      path('#ffade2', rect(11, 2, 3, 8)),
    ],
    'number-base': label('01'),
    'markdown-preview': lettering('M', 0, 1, 2) + 'M9 1h2v6h3v2h-2v2H9V9H7V7h2z',
  },
  text: {
    'word-counter': label('T') + rect(12, 3, 2, 2) + rect(12, 6, 2, 2) + rect(12, 9, 2, 2),
    'case-converter': lettering('A', 0, 1, 2) + lettering('a', 9, 6),
    'line-dedupe': rect(0, 1, 14, 2) + rect(0, 5, 7, 2) + rect(0, 9, 14, 2) + rect(9, 5, 3, 2),
    'sort-lines': rect(0, 1, 7, 2) + rect(0, 5, 5, 2) + rect(0, 9, 3, 2) + 'M10 0h2v7h2v2h-2v2h-2V9H8V7h2z',
    'find-replace': find,
    'text-cleaner': spark,
    'line-numbering': lettering('1', 0, 0) + lettering('2', 0, 7) + rect(5, 2, 9, 2) + rect(5, 8, 9, 2),
    'unicode-inspector': label('U+'),
    'text-reverse': swap,
    'text-normalize': normal,
    'lorem-ipsum': zip,
    'text-hex': label('FF'),
  },
  security: {
    'passphrase-generator': rect(0, 2, 6, 3) + rect(8, 2, 6, 3) + rect(0, 7, 9, 3) + rect(11, 7, 3, 3),
    'file-checksum': hash,
    'file-integrity': check,
    'hmac-generator': label('HM'),
    'file-encrypt': 'M4 0h6v2h2v3h2v7H0V5h2V2h2zM4 2v3h6V2zM6 7v3h2V7z',
    'file-decrypt': key,
    'text-hash': label('T') + rect(0, 1, 2, 10) + rect(12, 1, 2, 10),
    'random-bytes': marker + rect(3, 2, 2, 2) + rect(6, 5, 2, 2) + rect(9, 8, 2, 2),
  },
  design: {
    'qr-reader': [path(ink, qr), path('#ea2963', rect(0, 5, 14, 2))],
    'color-converter': [
      path(blue, rect(0, 2, 8, 8)),
      path(red, rect(6, 2, 8, 8)),
      path('#8848b3', rect(6, 2, 2, 8)),
    ],
    'color-palette': swatches,
    'css-gradient': ['#351664', '#763398', '#bc4ab2', '#e95d8c', '#ff8352', '#ffad36', '#ffd342'].map(
      (c, i) => path(c, rect(i * 2, 1, 2, 10)),
    ),
    'css-shadow': [
      path('#8c649d', rect(4, 3, 10, 9)),
      path('#ed69aa', rect(0, 0, 11, 9)),
      path(white, rect(2, 2, 7, 5)),
    ],
    'contrast-checker': marker + rect(2, 2, 5, 8),
    'aspect-ratio': ring(0, 1, 14, 10) + rect(3, 4, 4, 4),
    'url-parser': find,
    'query-editor': label('?'),
  },
  calculators: {
    scientific: label('FX'),
    percentage: ring(0, 0, 5, 5, 1) + ring(9, 7, 5, 5, 1) + label('/'),
    'unit-converter': swap,
    'data-storage': bars([12, 8, 12, 8, 12]),
    temperature: 'M5 1h2v6h1v4H2V7h1V1h2z' + ring(9, 0, 5, 5, 1),
    'time-zone': clock,
    'date-difference': ring(0, 1, 14, 11) + rect(4, 5, 6, 2),
    'age-calculator':
      'M1 5h12v5h1v2H0v-2h1zM3 7v1h8V7z' + rect(3, 1, 2, 3) + rect(6, 0, 2, 4) + rect(9, 1, 2, 3),
    'ratio-calculator': label('1:2'),
    average: label('X') + rect(1, 0, 12, 1),
  },
}
function draw(category, mark) {
  const [color, frame] = frames[category]
  const offset = { developer: 7, security: 8, calculators: 3, files: 7, pdf: 8 }[category] ?? 6
  return (
    frame +
    `<g transform="translate(5 ${offset})">${typeof mark === 'string' ? path(color, mark) : mark.join('')}</g>`
  )
}
const dir = new URL('../src/builtins/', import.meta.url)
for (const folder of (await readdir(dir, { withFileTypes: true }))
  .filter((f) => f.isDirectory())
  .map((f) => f.name)
  .sort()) {
  const spec = JSON.parse(await readFile(new URL(folder + '/manifest.json', dir), 'utf8'))
  symbol('tool-' + spec.id, draw(spec.category, label(spec.glyph)))
}
for (const [group, entries] of Object.entries(groups)) {
  for (const [id, mark] of Object.entries(entries)) symbol('tool-' + id, draw(group, mark))
}
for (const [id, body] of Object.entries(shortcuts)) symbol('tool-' + id, body)
// Use a colour wheel for the design family. The QR symbol belongs to its generator.
symbols[0] = symbols[0].replace(
  art('design'),
  path('#462448', 'M7 1h10v2h4v4h2v9h-2v3h-6v4H6v-2H3v-4H1V7h2V4h4z') +
    path('#ffc3e8', 'M7 3h10v2h2v3h2v7h-2v2h-6v4H7v-2H5v-3H3V8h2V6h2z') +
    path('#de2c63', rect(6, 7, 4, 4)) +
    path('#fd9b16', rect(12, 5, 4, 4)) +
    path('#3283d9', rect(15, 11, 4, 4)) +
    path('#7635a2', rect(6, 14, 4, 4)),
)
symbol('audio', draw('audio', 'M4 0h9v9h-2v1H8V6h3V3H6v7H4v2H0V8h4z'))
symbol('calculators', draw('calculators', lettering('123', 1, 3)))

// Navigation uses full-colour objects. Action controls inherit the button colour.
symbol(
  'nav-home',
  path('#522f26', 'M0 11h2V9h2V7h2V5h2V3h2V1h4v2h2v2h2V3h3v6h1v2h2v3h-3v9H3v-9H0z') +
    path('#f35c43', 'M3 11h2V9h2V7h2V5h2V3h2v2h2v2h2v2h2v2h2v1H3z') +
    path('#ffcf82', 'M5 14h14v7h-5v-6h-4v6H5z') +
    path('#77d9ee', rect(6, 15, 3, 3) + rect(15, 15, 3, 3)),
)
symbol(
  'nav-grid',
  [green, blue, '#b57aee', gold]
    .map((c, i) => {
      const x = 1 + (i % 2) * 12,
        y = 1 + Math.floor(i / 2) * 12
      return (
        path(ink, rect(x, y, 10, 10)) +
        path(c, rect(x + 2, y + 2, 6, 6)) +
        path(white, rect(x + 2, y + 2, 3, 1))
      )
    })
    .join(''),
)
symbol(
  'nav-star',
  path('#724417', 'M10 0h4v4h2v3h7v5h-2v2h-2v2h1v7h-4v-2h-3v-1h-2v1H8v2H4v-7h1v-2H3v-2H1V7h7V4h2z') +
    path(gold, 'M11 4h2v2h1v3h7v2h-2v2h-2v4h1v3h-2v-1h-3v-1h-2v1H8v1H6v-3h1v-4H5v-2H3V9h7V6h1z') +
    path('#fff8aa', rect(7, 10, 5, 2)),
)
symbol(
  'nav-clock',
  path(ink, 'M7 1h10v2h4v4h2v10h-2v4h-4v2H7v-2H3v-4H1V7h2V3h4z') +
    path('#88d9f9', 'M7 3h10v2h2v2h2v10h-2v2h-2v2H7v-2H5v-2H3V7h2V5h2z') +
    path(white, rect(6, 6, 12, 12)) +
    path(ink, 'M11 6h2v6h4v2h-6z'),
)
symbol(
  'nav-workspace',
  path('#683d22', 'M1 3h9v2h12v5h2v7h-1v4h-2v1H1z') +
    path('#de8c20', rect(3, 7, 17, 12)) +
    path(white, rect(5, 8, 13, 4)) +
    path('#ffda54', 'M5 12h17v3h-1v5H3v-4h2z'),
)
symbol(
  'nav-workflow',
  path(ink, 'M1 2h10v4h8v8h4v9H13v-9h4V8h-6v4H1z') +
    path('#a984fa', rect(3, 4, 6, 6)) +
    path('#56d69a', rect(15, 16, 6, 5)),
)
symbol(
  'nav-extensions',
  path(ink, 'M2 5h6V2h2V0h5v2h2v3h5v6h-3v4h3v7H2v-7h3v-4H2z') +
    path('#46c699', 'M4 7h6V4h1V2h3v2h1v3h5v2h-3v8h3v3H4v-3h3V9H4z') +
    path(white, rect(9, 12, 6, 2) + rect(11, 10, 2, 6)),
)
symbol(
  'nav-shield',
  path('#163e3c', 'M9 1h6v2h7v12h-2v3h-3v3h-3v2h-4v-2H7v-3H4v-3H2V3h7z') +
    path('#33bc89', 'M10 3h4v2h6v9h-2v3h-3v2h-2v1h-2v-1H9v-2H6v-3H4V5h6z') +
    `<g transform="translate(5 5)">${path(white, check)}</g>`,
)
symbol(
  'nav-settings',
  path(ink, 'M9 1h6v3h3V3h3v6h2v6h-2v6h-4v-1h-2v3H9v-3H7v1H3v-6H1V9h2V3h4v1h2z') +
    path('#9ab6d1', 'M11 3h2v3h6v5h2v2h-2v5h-6v3h-2v-3H5v-5H3v-2h2V6h6z') +
    path(ink, ring(8, 8, 8, 8)),
)
await writeFile(
  new URL('../public/assets/sprites.svg', import.meta.url),
  '<svg xmlns="http://www.w3.org/2000/svg">\n' + symbols.join('\n') + '\n</svg>\n',
)
