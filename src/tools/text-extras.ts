import { algorithm, hex, subtle } from '../engine/crypto'
import { bytesToBase64 } from './foundation'
import type { Processor } from '../engine/types'
import { number } from '../engine/validation'

const paragraph =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.'

export const process: Processor = async (id, { options }) => {
  const text = options.text ?? ''
  switch (id) {
    case 'text-reverse':
      return {
        text: Array.from(
          new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text),
          ({ segment }) => segment,
        )
          .reverse()
          .join(''),
      }
    case 'text-normalize': {
      const form = options.form as 'NFC' | 'NFD' | 'NFKC' | 'NFKD'
      return { text: text.normalize(form) }
    }
    case 'lorem-ipsum': {
      const count = number(options.count, 'a paragraph count', 1, Number.MAX_SAFE_INTEGER)
      return { text: Array.from({ length: count }, () => paragraph).join('\n\n') }
    }
    case 'text-hex': {
      if (options.mode !== 'decode')
        return { text: hex(new TextEncoder().encode(text)).match(/../g)?.join(' ') ?? '' }
      const input = text.replace(/\s/g, '')
      if (!/^(?:[\da-f]{2})*$/i.test(input)) throw new Error('Enter complete hexadecimal byte pairs.')
      const bytes = Uint8Array.from(input.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16))
      return { text: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) }
    }
    case 'text-hash':
      return {
        text: hex(await subtle().digest(algorithm(options.algorithm), new TextEncoder().encode(text))),
      }
    case 'random-bytes': {
      const bytes = new Uint8Array(number(options.count, 'a byte count', 1, Number.MAX_SAFE_INTEGER))
      for (let offset = 0; offset < bytes.length; offset += 65536)
        crypto.getRandomValues(bytes.subarray(offset, offset + 65536))
      return { text: options.format === 'base64' ? bytesToBase64(bytes) : hex(bytes) }
    }
    default:
      throw new Error('Unknown text utility.')
  }
}
