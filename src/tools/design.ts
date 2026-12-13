import { canvas2d, decodeRaster } from '../engine/raster'
import type { JobResult, Processor } from '../engine/types'
import { number } from '../engine/validation'

type RGB = [number, number, number]
type HSL = [number, number, number]

function toRgb([h, s, l]: HSL): RGB {
  const hue = ((h % 360) + 360) % 360
  const saturation = s / 100
  const lightness = l / 100
  const amplitude = saturation * Math.min(lightness, 1 - lightness)
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    return Math.round(255 * (lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return [channel(0), channel(8), channel(4)]
}

function toHsl(rgb: RGB): HSL {
  const [r, g, b] = rgb.map((channel) => channel / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const light = (max + min) / 2
  if (delta === 0) return [0, 0, light * 100]
  const hue = max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return [(hue * 60 + 360) % 360, (100 * delta) / (1 - Math.abs(2 * light - 1)), 100 * light]
}

function color(input: string) {
  const text = input.trim().toLowerCase()
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text)
  if (match) {
    const value = match[1].length === 3 ? Array.from(match[1], (digit) => digit.repeat(2)).join('') : match[1]
    return value.match(/../g)!.map((part) => Number.parseInt(part, 16)) as RGB
  }
  const decimal = '(-?\\d+(?:\\.\\d+)?)'
  const rgb = new RegExp(`^rgb\\(\\s*${decimal}\\s*[, ]\\s*${decimal}\\s*[, ]\\s*${decimal}\\s*\\)$`).exec(
    text,
  )
  const hsl = new RegExp(`^hsl\\(\\s*${decimal}\\s*[, ]\\s*${decimal}%\\s*[, ]\\s*${decimal}%\\s*\\)$`).exec(
    text,
  )
  if (rgb)
    return rgb.slice(1).map((value) => Math.round(number(value, 'an RGB channel', 0, 255, false))) as RGB
  if (hsl)
    return toRgb([
      number(hsl[1], 'a hue', -Number.MAX_VALUE, Number.MAX_VALUE, false),
      number(hsl[2], 'saturation', 0, 100, false),
      number(hsl[3], 'lightness', 0, 100, false),
    ])
  throw new Error('Enter a HEX, rgb(), or hsl() color.')
}

const hexColor = (rgb: RGB) => '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')
const light = (rgb: RGB) =>
  rgb
    .map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0)

function factTable(entries: [string, string][]): JobResult {
  return { facts: entries, text: entries.map(([label, value]) => `${label}: ${value}`).join('\n') }
}

function urlValue(text: string) {
  try {
    return new URL(text)
  } catch (error) {
    throw new Error('Enter a valid absolute URL, including its scheme.', { cause: error })
  }
}

async function qr(text: string, scale: number, ecc: string) {
  const { default: encodeQR } = await import('qr')
  if (!text) throw new Error('Enter the content to encode.')
  const correction =
    (['low', 'medium', 'quartile', 'high'] as const).find((value) => value === ecc) ?? 'medium'
  const pixels = encodeQR(text, 'raw', { ecc: correction, border: 4 })
  const { canvas, context } = canvas2d(pixels.length * scale, pixels.length * scale)
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = 'black'
  pixels.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) context.fillRect(x * scale, y * scale, scale, scale)
    }),
  )
  return new File([await canvas.convertToBlob()], 'qr-code.png', { type: 'image/png' })
}

export const process: Processor = async (id, { options, files }) => {
  switch (id) {
    case 'qr-generator':
      return {
        files: [
          await qr(
            options.text,
            number(options.scale, 'pixels per module', 1, Number.MAX_SAFE_INTEGER),
            options.ecc,
          ),
        ],
      }
    case 'qr-reader': {
      const { default: decode } = await import('qr/decode.js')
      const { image } = await decodeRaster(files[0])
      try {
        const { context } = canvas2d(image.width, image.height)
        context.drawImage(image, 0, 0)
        const pixels = context.getImageData(0, 0, image.width, image.height)
        try {
          return { text: decode(pixels, { effort: Infinity, timeLimit: Infinity }) }
        } catch (error) {
          throw new Error('No QR code could be read from this image.', { cause: error })
        }
      } finally {
        image.close()
      }
    }
    case 'color-converter': {
      const rgb = color(options.color)
      const [h, s, l] = toHsl(rgb).map((value) => Math.round(value * 100) / 100)
      return {
        ...factTable([
          ['HEX', hexColor(rgb)],
          ['RGB', `rgb(${rgb.join(', ')})`],
          ['HSL', `hsl(${h}, ${s}%, ${l}%)`],
        ]),
        colors: [hexColor(rgb)],
      }
    }
    case 'color-palette': {
      const [h, s, l] = toHsl(color(options.color))
      const offset =
        options.scheme === 'complementary'
          ? [0, 180]
          : options.scheme === 'triadic'
            ? [0, 120, 240]
            : [0, -30, 30]
      const colors = offset.map((add) => hexColor(toRgb([h + add, s, l])))
      return { text: colors.join('\n'), colors }
    }
    case 'css-gradient': {
      const from = hexColor(color(options.from))
      const to = hexColor(color(options.to))
      const rotation = number(options.angle, 'an angle', -Number.MAX_VALUE, Number.MAX_VALUE, false)
      const gradient = `linear-gradient(${rotation % 360}deg, ${from}, ${to})`
      return { text: `background: ${gradient};`, colors: [from, to] }
    }
    case 'css-shadow': {
      const px = (id: string, min = -Number.MAX_VALUE) =>
        `${number(options[id], id, min, Number.MAX_VALUE, false)}px`
      const rgb = color(options.color)
      const alpha = number(options.opacity, 'opacity', 0, 100) / 100
      return {
        text: `box-shadow: ${options.inset === 'true' ? 'inset ' : ''}${px('x')} ${px('y')} ${px('blur', 0)} ${px('spread')} rgb(${rgb.join(' ')} / ${alpha});`,
      }
    }
    case 'contrast-checker': {
      const foreground = color(options.foreground)
      const background = color(options.background)
      const a = light(foreground)
      const b = light(background)
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      return {
        ...factTable([
          ['Contrast ratio', `${ratio.toFixed(2)}:1`],
          ['AA normal text', ratio >= 4.5 ? 'Passes contrast threshold' : 'Below contrast threshold'],
          ['AA large text', ratio >= 3 ? 'Passes contrast threshold' : 'Below contrast threshold'],
          ['AAA normal text', ratio >= 7 ? 'Passes contrast threshold' : 'Below contrast threshold'],
        ]),
        colors: [hexColor(foreground), hexColor(background)],
      }
    }
    case 'url-parser': {
      const url = urlValue(options.url)
      return factTable([
        ['Scheme', url.protocol],
        ['Origin', url.origin],
        ['Path', url.pathname],
        ['Fragment', url.hash],
        ['Query parameters', JSON.stringify([...url.searchParams])],
      ])
    }
    case 'query-editor': {
      const url = urlValue(options.url)
      if (!options.key) throw new Error('Enter a parameter name.')
      if (options.mode === 'delete') url.searchParams.delete(options.key)
      else if (options.mode === 'append') url.searchParams.append(options.key, options.value)
      else url.searchParams.set(options.key, options.value)
      return { text: url.href }
    }
    default:
      throw new Error('Unknown web or design utility.')
  }
}
